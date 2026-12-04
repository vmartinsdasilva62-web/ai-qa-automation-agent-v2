# Client projects

Create `clients/<id>/tests/{unit,integration,api,e2e}/` for approved client tests. Use `.spec.ts` files. The ID in the configuration must match the folder name. Use `target: custom`, a permitted baseURL, `startDemo: false` and `authorized: true` only after authorization. Do not reuse the demo task CRUD tests against a client's server. Keep client-specific data and code out of public repositories. Unit/integration tests require access to the relevant code, fixtures and dependencies. Custom tests are executable code: review before running and isolate them as needed. This project does not sandbox tests.

`custom-demo` is a fictional local example. Its unit test exercises an independent discount function; its API test calls the demo health endpoint. It is separate from the 23 regression tests.
