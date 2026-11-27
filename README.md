# Job board

A small job board for an insiderOne work sample. It is made up: the jobs and
companies are not real.

## Run it

You need Node 20 or newer. There are no packages to install.

```
npm start      # then open http://localhost:3000
npm test       # runs the tests in test/
```

## What is here

- `server.js`: the web server. `GET /api/jobs?q=` lists jobs, `GET /` serves the page.
- `lib/jobs.js`: reading and searching the jobs. Pure functions.
- `jobs.json`: the jobs.
- `public/`: the page and its script.
- `test/`: tests, using Node's built-in test runner.

## What was built

Click **Save** beside a job to keep it for later. The saved list appears on
the same page, where you can remove jobs from it. Saved jobs stay in the list
after a refresh or server restart, and saving a job twice won't create a duplicate.

The API returns a clear error for an unknown job ID and queues changes to
avoid losing simultaneous updates.

The page uses `POST /api/saved` with a JSON body such as `{"jobId":"j1"}`
to save a job, `GET /api/saved` to load the list, and
`DELETE /api/saved/:jobId` to remove one. The tests cover these operations,
invalid input, duplicate and simultaneous saves, and persistence after restart.

## One decision and why

The server stores saved job IDs in `saved.json` and looks up the details in
the existing jobs file. This keeps job details in one place instead of saving
duplicate copies. The saved file is created when the list first changes.

## What I'd do next

With more time, I'd add browser tests for the buttons and page, and consider
more robust storage if the app needed to support multiple users or processes.

## Tool assistance

I used OpenAI Codex to write the saved-jobs interface, API, tests, and README
updates. I requested changes to place the Save buttons on the right and keep
the saved jobs list on the same page.
