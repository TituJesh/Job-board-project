const list = document.getElementById("jobs");
const savedList = document.getElementById("saved");
const search = document.getElementById("search");
const status = document.getElementById("status");
let searchVersion = 0;
let savedVersion = 0;

async function request(url, options) {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

function jobItem(job, action, label) {
  const li = document.createElement("li");
  li.className = "job-item";
  const details = document.createElement("div");
  details.textContent = `${job.title} at ${job.company}, ${job.location}. Rs ${job.stipend.toLocaleString("en-IN")} a month.`;
  const button = document.createElement("button");
  button.textContent = label;
  button.setAttribute("aria-label", `${label} ${job.title} at ${job.company}`);
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      await action(job.id);
      await showSaved();
      status.textContent = label === "Save" ? "Job saved." : "Job removed.";
    } catch (err) { status.textContent = `Could not update saved jobs: ${err.message}`; }
    finally { button.disabled = false; }
  });
  li.append(details, button);
  return li;
}

async function show(query = "") {
  const version = ++searchVersion;
  try {
    const jobs = await request(`/api/jobs?q=${encodeURIComponent(query)}`);
    if (version !== searchVersion) return;
    list.replaceChildren(...jobs.map((job) => jobItem(job, (jobId) => request("/api/saved", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId })
    }), "Save")));
  } catch (err) { status.textContent = `Could not load jobs: ${err.message}`; }
}

async function showSaved() {
  const version = ++savedVersion;
  const jobs = await request("/api/saved");
  if (version !== savedVersion) return;
  savedList.replaceChildren(...jobs.map((job) => jobItem(job, (id) => request(`/api/saved/${encodeURIComponent(id)}`, { method: "DELETE" }), "Remove")));
  if (!jobs.length) {
    const empty = document.createElement("li");
    empty.textContent = "No saved jobs yet.";
    savedList.append(empty);
  }
}

search.addEventListener("input", () => show(search.value));
show();
showSaved().catch((err) => { status.textContent = `Could not load saved jobs: ${err.message}`; });
