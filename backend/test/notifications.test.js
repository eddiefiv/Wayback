const assert = require("node:assert/strict");
const { after, test } = require("node:test");
const { once } = require("node:events");
const app = require("../server");

let server;

test("community notifications endpoint requires authentication", async () => {
    server = app.listen(0);
    await once(server, "listening");

    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/api/notifications/mine`);

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), {
        error: "Authentication is required."
    });
});

after(() => {
    if (server) {
        server.close();
    }
});
