const assert = require("node:assert/strict");
const { after, test } = require("node:test");
const { once } = require("node:events");
const app = require("../server");

let server;

async function getServerUrl(path) {
    if (!server) {
        server = app.listen(0);
        await once(server, "listening");
    }

    return `http://127.0.0.1:${server.address().port}${path}`;
}

function assertSecurityHeaders(response) {
    assert.match(response.headers.get("content-security-policy") || "", /frame-ancestors 'none'/);
    assert.equal(response.headers.get("x-frame-options"), "DENY");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("server"), null);
    assert.equal(response.headers.get("x-powered-by"), null);
}

test("community notifications endpoint requires authentication", async () => {
    const response = await fetch(await getServerUrl("/api/notifications/mine"));

    assert.equal(response.status, 401);
    assertSecurityHeaders(response);
    assert.deepEqual(await response.json(), {
        error: "Authentication is required."
    });
});

test("staff matches endpoint is registered and requires authentication", async () => {
    const response = await fetch(await getServerUrl("/api/items/matches/staff"));

    assert.equal(response.status, 401);
    assertSecurityHeaders(response);
    assert.deepEqual(await response.json(), {
        error: "Authentication is required."
    });
});

after(() => {
    if (server) {
        server.close();
    }
});
