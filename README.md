# DemoRoom

A REST API for sharing music demos and commenting on different versions of a recording.

## Run locally

1. With Node.js and MongoDB available, run `npm ci`.
2. Copy `.env.example` to `.env`. Set `MONGODB_URI`, use a random `JWT_SECRET` of at least 32 characters and set `JWT_EXPIRES_IN=15m`.
3. Run `npm start` and open [Swagger](http://localhost:3000/api-docs).

Register, log in and paste the token into **Authorize**. Create a band before uploading your first demo.

The sample MP3s are in `recordings/`. New uploads stay in `uploads/` on the computer running the server.

Run `npm test` for the automated tests. The [REST Client examples](requests/api.http) include setup instructions.
