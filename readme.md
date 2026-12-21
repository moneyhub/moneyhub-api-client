# Moneyhub API Client

## Introduction

This is an Node.JS client for the [Moneyhub API](https://docs.moneyhubenterprise.com/docs). It currently supports the following features:

- Getting the list of supported banks
- Registering users
- Deleting users
- Generating authorisation urls for new and existing users
- Getting access tokens and refresh tokens from an authorisation code
- Refreshing access tokens
- Deleting user connections
- Getting access tokens with client credentials
- CRUD actions for accounts
- CRUD actions for transactions
- Generate authorisation url for payments
- Add Payees
- Get Payees and payments
- Add Pay links
- Get Pay links
- Get categories
- CRUD actions on projects
- CRUD actions on transaction attachments
- CRUD actions on transaction splits
- Get a tax return for a subset of transactions
- Get the regular transactions on an account
- Get beneficiaries
- Create reseller check requests and get consent history
- Standard financial statements
- Legacy bank connections listing
- CAAS (Categorisation as a Service) API for advanced transaction enrichment and categorisation

Currently this library supports `client_secret_basic`, `client_secret_jwt` and `private_key_jwt` authentication.

## Upgrading from 3.x

The breaking changes when upgrading are outlined below:

- Normalisation of all methods to use object destructuring to pass parameters. Please refer to the docs of each method when migrating to this version

- Delete methods only return the status code when successful

- All methods to retrieve data return the body response as json, on previous versions some methods were returning the full response from the got library.

- When our API response code is not 2xx an HTTP error is thrown. Includes a response property with more information.

- Removal of all the methods with the suffix `WithToken`. To migrate to this version you can use the method with the same name but without the suffix. e.g `getUserConnectionsWithToken()` => `getUserConnections()`

For the full list of changes please refer to the [changelog](CHANGELOG.md)

## Upgrading from 4.x

The major upgrade from version 4.x is that the library now caters for TypeScript. To allow for this, the factory method that creates the client instance is now a named export rather than a default export.

```js
// v4.x
const Moneyhub = require("@mft/moneyhub-api-client")

// v5.x
const {Moneyhub} = require("@mft/moneyhub-api-client")
```

## Changelog

[Learn about the latest improvements and breaking changes](CHANGELOG.md).

## Publishing (maintainers)

Official releases are published to npm by **GitHub Actions** when a [GitHub Release](https://github.com/moneyhub/moneyhub-api-client/releases) is published (see `.github/workflows/publish.yml`). The publish workflow runs lint and build on GitHub-hosted runners. Live integration tests are not part of publish; they run in the private synced repository (allowlisted IPs / secrets). Do not rely on publishing from a developer machine.

The `prepublishOnly` lifecycle script runs **`scripts/assert-github-actions-publish.js`** before the build. It exits with an error unless `GITHUB_ACTIONS` is set (as it is in GitHub Actions), so a normal local `npm publish` is blocked. That reduces accidental publishes; it is **not** a security boundary on its own—npm access control and trusted publishing still matter.

To bypass the check in a **documented emergency** only, you can run `npm publish --ignore-scripts` (this skips all lifecycle scripts, including the build step in `prepublishOnly`, so you must ensure the package is already built and correct).

## Prerequisites

To use this API client you will need:

- Node.js >= 18.0.0
- A `client_id`, `client_secret` and `redirect_uri` of a registered API client
- The url of the Moneyhub identity service for the environment you are connecting to (https://identity.moneyhub.co.uk)
- The url for the API gateway for the environment that you are connecting to (https://api.moneyhub.co.uk/v3)

## To install

`npm install @mft/moneyhub-api-client`

## Creating JWKS

If you need to generate JWKS (JSON Web Key Set) for authentication with `private_key_jwt`, you can use the provided script:

```bash
npm run create-jwks -- --key-alg RS256 --key-size 2048 --key-use sig --alg RS256
```

### Options

- `--key-alg`: The key algorithm (default: uses the value from `--alg`)
- `--key-size`: The key size in bits (default: 2048)
- `--key-use`: The key usage, typically `sig` for signing (default: sig)
- `--alg`: The signing algorithm, e.g., `RS256`, `RS384`, `RS512` (default: RS256)

This will generate both public and private JWKS. The public keys should be added to your API client configuration in the Moneyhub Admin portal, and the private keys should be used as the `keys` value when configuring the Moneyhub API client.

## Usage

This module exposes a single factory function that accepts the following configuration:

```javascript
const {Moneyhub} = require("@mft/moneyhub-api-client")
const moneyhub = await Moneyhub({
  resourceServerUrl: "https://api.moneyhub.co.uk/v3",
  identityServiceUrl: "https://identity.moneyhub.co.uk",
  options: { // optional
    timeout: 60000, // request timeout in milliseconds
    retry: {
      limit: 3, // maximum number of retries
      methods: ["GET", "HEAD", "PUT", "DELETE", "OPTIONS", "TRACE"], // HTTP methods to retry
      statusCodes: [408, 413, 429, 500, 502, 503, 504, 521, 522, 524], // status codes to retry on
      maxRetryAfter: 5000 // maximum time to wait between retries in milliseconds
    },
  }
  client: {
    client_id: "your client id",
    client_secret: "your client secret",
    token_endpoint_auth_method: "client_secret_basic",
    id_token_signed_response_alg: "RS256",
    request_object_signing_alg: "none",
    redirect_uri: "https://your-redirect-uri",
    response_type: "code",
    keys: [
      /* your jwks */
    ],
    /* optionally use Mutual TLS certificates */
    mTLS: {
      tls_client_certificate_bound_access_tokens: true,
      cert: readFileSync(path.join(__dirname, "../certs/cert.pem")),
      key: readFileSync(path.join(__dirname, "../certs/key.pem")),
    }
  },
})
```
## Options
When making calls to our methods that require authentication, you can provide an extra argument at the end of these methods. This argument must be an object with these optional keys:

```js
{
  token: "full.access.token" // if specified will be added to authorisation header of request
  headers: {
    Authorization: "Bearer full.access.token" // can be used to specify authorisation header or additional headers
  },
  version: "v3" // Forces an specific API version when calling the method
}
```
Example usages

```javascript
const accounts = await moneyhub.getAccounts({
  userId: "user-id",
  params: {},
}, {});

const accounts = await moneyhub.getAccounts({
  params: {},
}, {
  token: "full.access.token"
});

const accounts = await moneyhub.getAccounts({
  params: {},
}, {
  headers: {
    Authorization: "Bearer full.access.token"
  }
});

const accounts = await moneyhub.getAccountsList({
  params: {},
}, {
  version: "v2"
});
```

At least one of the following parameters needs to be passed in to any api call that requires user authentication:

- **userId**: Automatically requests a token for this userId with the correct scopes
- **token**: The token will be added as bearer authorization header
- **Authorization header**: The full authorisation header can be passed in

## Using the client behind a gateway

The client keeps the original resource URLs in config (`resourceServerUrl`, `identityServiceUrl`, `caasResourceServerUrl`, `osipResourceServerUrl`, `accountConnectUrl`). You can optionally set a **gateway URL** for each resource (`gatewayResourceServerUrl`, `gatewayIdentityServiceUrl`, `gatewayCaasResourceServerUrl`, `gatewayOsipResourceServerUrl`, `gatewayAccountConnectUrl`). **Only when a gateway URL is set** for a resource does the client use that URL for requests to that resource and rewrite responses to it. If you only route one resource through a gateway, set only that resource’s gateway URL; the others stay on the original URLs and no rewriting occurs for them. Example:

```javascript
const moneyhub = await Moneyhub({
  resourceServerUrl: "https://api.moneyhub.co.uk/v3",
  identityServiceUrl: "https://identity.moneyhub.co.uk",
  gatewayResourceServerUrl: "https://my-gateway.example.com/moneyhub/v3",
  gatewayIdentityServiceUrl: "https://my-gateway.example.com/moneyhub/identity",
  options: {
    openIdConfigCacheTtlMs: 3600000, // optional; default 1 hour
  },
  client: { /* ... */ },
})
```

Behaviour:

- **Identity**: When `gatewayIdentityServiceUrl` is set, the client fetches the OpenID discovery document from that URL and rewrites endpoint URLs in the document to use it, so that authorization, token exchange, and JWKS requests go through the gateway. When it is not set, discovery is fetched from `identityServiceUrl` and no rewriting is applied.
- **Resource server**: When `gatewayResourceServerUrl` (or `gatewayCaasResourceServerUrl` or `gatewayOsipResourceServerUrl`) is set, the client uses that URL for requests to that API and rewrites link URLs in responses (e.g. `links.self`, `links.next`, `links.prev`) to that base. When no gateway URL is set for that resource, the client uses the original URL and does not rewrite response links.

**Verifying behaviour**: Run the unit tests for the rewrite logic with `npx mocha --require ts-node/register "src/__tests__/discovery.ts"`; run the integration tests for gateway rewriting with `npm run test -- -g "Gateway URL rewriting"` (or run the full test suite as described in [Running Tests](#running-tests)); in production, check your gateway access logs to confirm identity and API requests hit the gateway, or inspect `getOpenIdConfig()` and any `response.links` to see gateway URLs.

### Security considerations

The following points are intended for security review (e.g. by banks or regulated entities).

- **Rewrite target is always a configured gateway URL**  
  URLs are rewritten only to the gateway base URLs you supply (`gatewayIdentityServiceUrl`, `gatewayResourceServerUrl`, etc.). The client never uses a URL from a response or discovery document as the *target* of the rewrite. An attacker who could influence response content cannot cause the client to send traffic to an arbitrary or malicious host.

- **TLS and certificates**  
  The client validates TLS only to the configured base (the gateway). The gateway is responsible for TLS to the upstream identity and API services. No new certificate or trust store requirements are introduced by the library.

- **OIDC issuer claim and discovery `issuer`**  
  ID tokens from the identity provider carry an `iss` (issuer) claim. Many OIDC clients validate that the token’s `iss` matches the Issuer’s `issuer` from discovery. When using a gateway, the implementation may leave the discovery `issuer` field unchanged so that token validation continues to expect the IdP’s canonical `iss`; or the identity service behind the gateway may be configured to issue tokens with `iss` equal to the gateway URL. See the release notes or implementation docs for the chosen behaviour so you can align with your IdP and validation policies.

- **Response body integrity**  
  The client modifies response bodies (e.g. `links`) for resource server responses. If you sign or checksum the *full* response body elsewhere, rewriting URL fields would invalidate that. Treat the client as the consumer of the API for integrity purposes, or apply signing after the client (e.g. at the gateway) so the signed payload is the rewritten one.

- **Secrets**  
  Client credentials, keys, and tokens are used as in the standard flow. No new storage, logging, or transmission of secrets is introduced by the gateway rewrite logic.

### Governance considerations

- **Change control and risk**  
  The gateway feature alters outbound request behaviour (discovery used for the Issuer) and response bodies (resource server links). Release notes and CHANGELOG describe the change. Summary: enables gateway-only routing; no new external dependency; rewrite targets are config-only; considerations include issuer claim alignment and response body integrity as above.

- **Audit and assurance**  
  To demonstrate that traffic to Moneyhub goes through your approved gateway, set the relevant gateway URLs and use the verification steps above (tests, gateway logs, inspection of `getOpenIdConfig()` and `response.links`). Internal or external audit can rely on config plus these verification steps.

- **Third-party and supply chain**  
  The client uses `@isaacs/ttlcache` for OIDC discovery caching. Rewrite targets are never taken from responses or discovery documents.

- **Regulatory and outsourcing**  
  Use of a gateway is your architectural choice; this feature makes it possible for the client to honour that choice. Regulatory implications (e.g. outsourcing, record-keeping) remain with your use of the gateway and the Moneyhub service, not with the library change itself.

## API
Once the api client has been initialised it provides a simple promise based interface with the following methods:

### Auth API

The options below can be set on the following URL generating methods:

- `getAuthorizeUrl`
- `getAuthorizeUrlForCreatedUser`
- `getReauthAuthorizeUrlForCreatedUser`
- `getRefreshAuthorizeUrlForCreatedUser`

The `expirationDateTime` and `transactionFromDateTime` options can be set according to the [AIS Consents documentation](https://docs.moneyhubenterprise.com/docs/ais-consents)

Set `enableAsync` to true if you wish to make an AIS connection that won't wait for accounts and transactions to be fetched.

Set `accVerification` to true to add the `mh:account_verification` claim. This is independent of `enableAsync`.

**Note:** all methods generate an authorise URL using the Pushed Authorisation Request (PAR) method, see [here](https://docs.moneyhubenterprise.com/docs/pushed-authorisation-requests-par) for more details.

#### `getAuthorizeUrl`

This method returns an authorize url for your API client. You can redirect a user to this url, after which they will be redirected back to your `redirect_uri`.

[Financial institutions](https://docs.moneyhubenterprise.com/docs/bank-connections)

[Scopes](https://docs.moneyhubenterprise.com/docs/scopes)

[Claims](https://docs.moneyhubenterprise.com/docs/claims)

```javascript
const url = await moneyhub.getAuthorizeUrl({
  scope: "openid bank-id-scope other-data-scopes",
  state: " your state value", // optional
  nonce: "your nonce value", //optional
  claims: claimsObject, // optional
  permissions: ["ReadBeneficiariesDetail"], // optional - set of extra permissions to set for auth URL
  permissionsAction: "replace" // optional - replace default consent permissions. Defaults to "add"
  expirationDateTime: "2022-09-01T00:00:00.000Z", // optional
  transactionFromDateTime: "2020-09-01T00:00:00.000Z", // optional,
  enableAsync: false, // optional
  accVerification: false, // optional - adds mh:account_verification independently of enableAsync
});

// FAPI 2 / PKCE (server-side storage — never expose code_verifier to the browser)
const url = await moneyhub.getAuthorizeUrl({
  scope: "openid bank-id-scope",
  state: "your-state",
  nonce: "your-nonce",
  pkce: {
    generate: true,
    storeVerifier: async ({state, codeVerifier}) => {
      await storeVerifierServerSide(state, codeVerifier); // e.g. Redis keyed by state
    },
  },
});

// Default claims if none are provided
const defaultClaims = {
  id_token: {
    sub: {
      essential: true,
    },
    "mh:con_id": {
      essential: true,
    },
  },
};
```

#### `getAuthorizeUrlForCreatedUser`

This is a helper function that returns an authorize url for a specific user to connect to a specific bank. This function uses the following scope with the value of the bankId provided `id:${bankId} openid`.

[Financial institutions](https://docs.moneyhubenterprise.com/docs/bank-connections)

[Scopes](https://docs.moneyhubenterprise.com/docs/scopes)

[Claims](https://docs.moneyhubenterprise.com/docs/claims)

```javascript
const url = await moneyhub.getAuthorizeUrlForCreatedUser({
  bankId: "bank id to connect to",
  userId: "user id returned from the registerUser call",
  state: "your state value", // optional
  nonce: "your nonce value", // optional
  claims: claimsObject, // optional
  permissions: ["ReadBeneficiariesDetail"], // optional - set of extra permissions to set for auth URL
  permissionsAction: "replace" // optional - replace default consent permissions. Defaults to "add"
  enableAsync: false, // optional
});

// Scope used with the bankId provided
const scope = `id:${bankId} openid`;

// Default claims if none are provided
const defaultClaims = {
  id_token: {
    sub: {
      essential: true,
      value: userId, // userId provided
    },
    "mh:con_id": {
      essential: true,
    },
  },
};
```

#### `getReauthAuthorizeUrlForCreatedUser`

This is a helper function that returns an authorize url for a specific user to re authorize an existing connection. This function uses the scope `openid reauth`.

```javascript
const url = await moneyhub.getReauthAuthorizeUrlForCreatedUser({
  userId: "the user id",
  connectionId: "connection Id to re authorize",
  state: "your state value", // optional
  nonce: "your nonce value", // optional
  claims: claimsObject, // optional
  enableAsync: false, // optional
});

// Default claims if none are provided
const defaultClaims = {
  id_token: {
    sub: {
      essential: true,
      value: userId, // userId provided
    },
    "mh:con_id": {
      essential: true,
      value: connectionId, // connectionId provided
    },
  },
};
```

#### `getReconsentAuthorizeUrlForCreatedUser`

This is a helper function that returns a url for a specific user to reconsent an existing connection. This function uses the scope `openid reconsent`. The `expiresAt` date cannot be set to more than 90 days in the future. If `expiresAt` is not provided it will default to a date 90 days in the future. **Please note - this method should only be used for connections that have `tppConsent` set as `true`**.

```javascript
const url = await moneyhub.getReconsentAuthorizeUrlForCreatedUser({
        userId: "user id",
        connectionId: "connection ID to reconsent",
        state: "your state value", // optional
        nonce: "your nonce value", // optional
        claims: claimsObject // optional
        expiresAt: "ISO date-time string for new expiry of the connection" // optional - defaults to 90 days in future
});

// Default claims if none are provided
const defaultClaims = {
  id_token: {
    sub: {
      essential: true,
      value: userId, // userId provided
    },
    "mh:con_id": {
      essential: true,
      value: connectionId, // connectionId provided
    },
    "mh:consent": {
      value: {
        expirationDateTime: expiresAt, // expiresAt provided. If not provided defaults to a date 90 days in the future
      },
    },
  },
};
```

#### `getRefreshAuthorizeUrlForCreatedUser`

This is a helper function that returns an authorize url for a specific user to refresh an existing connection. This function uses the scope `openid refresh`. (Only relevant for legacy connections)

```javascript
const url = await moneyhub.getRefreshAuthorizeUrlForCreatedUser({
  userId: "the user id",
  connectionId: "connection Id to re refresh",
  state: "your state value", // optional
  nonce: "your nonce value", // optional
  claims: claimsObject, // optional
  enableAsync: false, // optional
});

// Default claims if none are provided
const defaultClaims = {
  id_token: {
    sub: {
      essential: true,
      value: userId, // userId provided
    },
    "mh:con_id": {
      essential: true,
      value: connectionId, // connectionId provided
    },
  },
};
```

#### `getAuthorizeUrlLegacy`

This method returns an authorize url for your API client using the legacy method (where a request object is generated and passed in as the `request` query parameter). You can redirect a user to this url, after which they will be redirected back to your `redirect_uri`. It has the same method signature as `getAuthorizeUrl`

```javascript
const url = await moneyhub.getAuthorizeUrlLegacy({
  scope: "openid bank-id-scope other-data-scopes",
  state: " your state value", // optional
  nonce: "your nonce value", //optional
  claims: claimsObject, // optional
  permissions: ["ReadBeneficiariesDetail"], // optional - set of extra permissions to set for auth URL
  permissionsAction: "replace" // optional - replace default consent permissions. Defaults to "add"
  expirationDateTime: "2022-09-01T00:00:00.000Z", // optional
  transactionFromDateTime: "2020-09-01T00:00:00.000Z", // optional,
  enableAsync: false, // optional
});
```

#### `exchangeCodeForTokensLegacy`

This is a legacy method to get tokens for a user.
After a user has successfully authorised they will be redirected to your redirect_uri with an authorization code. You can use this to retrieve access, refresh and id tokens for the user.

```javascript
const tokens = await moneyhub.exchangeCodeForTokensLegacy({
  code: "the authorization code",
  nonce: "your nonce value", // optional
  state: "your state value", // optional
  id_token: "your id token", // optional
});
```

#### `exchangeCodeForTokens`

After a user has successfully authorised they will be redirected to your redirect_uri with an authorization code. You can use this method to retrieve access, refresh and id tokens for the user.

The signature for this method changed in v3.
The previous function is available at 'exchangeCodeForTokensLegacy'

This method requires an object with two properties:

- `paramsFromCallback` : an object with all the params received at your redirect uri
- `localParams` : an object with params that you have in the local session for the user.
- `pkce` : optional hook to retrieve a stored `code_verifier` server-side (see below)

```javascript
const tokens = await moneyhub.exchangeCodeForTokens({
  paramsFromCallback: {
    "code": "the auth code",
    "id_token": "the id_token", // when code id_token response type is used
    "state": "state",
  },
  localParams: {
    "state": "state", // this must be from the local session not the redirect uri
    "nonce": "nonce", // this must be from the local session
    "sub": "the user id", // optional, but without this param, requests where there are missing cookies will fail
    "max_age", // optional, not normally required
    "response_type" // recommended to enhance securirty
    "code_verifier" // required if PKCE is used (or use pkce.consumeVerifier)
  }
})

// FAPI 2 / server-side PKCE — retrieve and delete stored verifier keyed by state
const tokens = await moneyhub.exchangeCodeForTokens({
  paramsFromCallback: { code, state },
  localParams: { state, nonce, sub: userId, response_type: "code" },
  pkce: {
    consumeVerifier: async ({ state }) => consumeVerifierServerSide(state),
  },
})
```

#### `getClientCredentialTokens`

Use this to get a client credentials access token.

```javascript
const tokens = await moneyhub.getClientCredentialTokens({
  scope: "the-required-scope",
  sub: "the user id", // optional
});
```

#### `refreshTokens`

Use this to get a new access token using a refresh token

```javascript
const tokens = await moneyhub.refreshTokens({
  refreshToken: "refresh-token",
});
```

### Auth Request URI

#### `requestObject`

Creates a request object

```javascript
const tokens = await moneyhub.requestObject({
  scope: "the-required-scope",
  state: "state",
  nonce: "nonce",
  claims: claimsObject,
});
```

#### `getRequestUri`

Use this to create a request uri from a request object

```javascript
const requestUri = await moneyhub.getRequestUri(requestObject);
```

#### `getAuthorizeUrlFromRequestUri`

Use this to retrieve an authorization url from a request uri

```javascript
const url = await moneyhub.getAuthorizeUrlFromRequestUri({
  requestUri: "request-uri",
});
```

### Auth Requests

#### `createAuthRequest`

Creates a connection auth request

```javascript
const tokens = await moneyhub.createAuthRequest({
  redirectUri: "redirect-uri",
  userId: "user-id",
  scope: "openid 1ffe704d39629a929c8e293880fb449a", // replace bank id with the bank you want to connect to
  categorisationType: "personal", // optional - defaults to personal
  permissions: ["ReadBeneficiariesDetail"], // optional - set of extra permissions to set for auth request
  permissionsAction: "replace" // optional - replace default consent permissions. Defaults to "add"
});
```

Creates a reauth auth request

```javascript
const tokens = await moneyhub.createAuthRequest({
  redirectUri: "redirect-uri",
  userId: "user-id",
  connectionId: "connection-id",
  scope: "openid reauth",
});
```

Creates a refresh auth request

```javascript
const tokens = await moneyhub.createAuthRequest({
  redirectUri: "redirect-uri",
  userId: "user-id",
  connectionId: "connection-id",
  scope: "openid refresh",
});
```

Creates a payment auth request

```javascript
const tokens = await moneyhub.createAuthRequest({
  redirectUri: "redirect-uri",
  userId: "user-id",
  connectionId: "connection-id",
  scope: "openid payment",
  payment: {
    payeeId: "payee-id",
    amount: 200,
    payeeRef: "Payee ref",
    payerRef: "Payer ref",
  },
});
```

Creates a reverse payment auth request

```javascript
const tokens = await moneyhub.createAuthRequest({
  redirectUri: "redirect-uri",
  userId: "user-id",
  connectionId: "connection-id",
  scope: "openid reverse_payment",
  reversePayment: {
    paymentId: "payment-id",
  },
});
```

#### `completeAuthRequest`

Completes an auth request successfully

```javascript
const tokens = await moneyhub.completeAuthRequest({
  id: "auth-request-id",
  authParams: {
    code: "code"
    state: "state",
    "id_token": "idToken",
  }
})
```

Completes an auth request with an error

```javascript
const tokens = await moneyhub.completeAuthRequest({
  id: "auth-request-id",
  authParams: {
    error: "error-code",
    error_description: "error description",
  },
});
```

#### `getAllAuthRequests`

Retrieves auth requests

```javascript
const tokens = await moneyhub.getAllAuthRequests({
  limit: 10, // optional
  offset: 0, // optional
});
```

#### `getAuthRequest`

Retrieve a single auth request

```javascript
const tokens = await moneyhub.getAuthRequest({
  id: "auth-request-id",
});
```

### User Management

#### `registerUser`

Helper method that gets the correct client credentials access token and then registers a user.

```javascript
const user = await moneyhub.registerUser({
  clientUserId: "your user id", // optional
});
```

#### `getUsers`

Returns all the users registered for your api-client

```javascript
const users = await moneyhub.getUsers({
  limit,
  offset,
  isDemo,
});
```

#### `getUser`

Get a single user by their id

```javascript
const user = await moneyhub.getUser({
  userId: "user-id",
});
```

#### `deleteUser`

Helper method that gets the correct client credentials access token and then deletes a user.

```javascript
const user = await moneyhub.deleteUser({
  userId: "user-id",
});
```

### User Connections

#### `getUserConnections`

Helper method that gets the correct client credentials access token and then gets all user connections.

```javascript
const user = await moneyhub.getUserConnections({
  userId: "user-id",
}, options);
```

#### `syncUserConnection`

Sync an existing user connection. This process will fetch the latest balances and transactions of the accounts attached to the connection. This method only returns the status of the syncing.

```javascript
const tokens = await moneyhub.syncUserConnection({
  userId,
  connectionId,
  customerIpAddress, // optional
  customerLastLoggedTime, // optional
  enableAsync, // optional
}, options);
```

#### `deleteUserConnection`

Helper method that gets the correct client credentials access token and then deletes a user connection.

```javascript
const user = await moneyhub.deleteUserConnection({
  userId: "user-id",
  connectionId: "connection-id",
}, options);
```

#### `getConnectionSyncs`

Retrieve the syncs for a given connection ID.

```javascript
const syncs = await moneyhub.getConnectionSyncs({
  userId: "user-id",
  connectionId: "connection-id",
  params: {
    limit: 10,
    offset: 0,
  },
}, options);
```

#### `getUserSyncs`

Retrieve the syncs for a given connection ID.

```javascript
const syncs = await moneyhub.getUserSyncs({
  userId: "user-id",
  params: {
    limit: 10,
    offset: 0,
  },
}, options);
```

#### `getSync`

Retrieve the syncs for the given sync ID.

```javascript
const syncs = await moneyhub.getSync({
  userId: "user-id",
  syncId: "sync-id",
}, options);
```

#### `updateUserConnection`

Helper method that updates a connection. Requires scope `user:update`. Currently only the consent can be updated by updating the `expiresAt` field. This field should be a valid date-time ISO string and not be more than 90 days away. This method can only be used by those clients that have bypassed consent (the `Enforce user consent` option in the Admin Portal). If successful returns a 204.

```javascript
const user = await moneyhub.updateUserConnection({
  userId: "user-id",
  connectionId: "connection-id",
  expiresAt: "2022-06-26T09:43:16.318+00:00"
}, options)
```

### SCIM User Management

Registers a SCIM user.

```javascript
const user = await moneyhub.registerSCIMUser({
  externalId: "your user id", 
  name: {
    givenName: "Andrea",
    familyName: "Hedley"
  },
  emails: [{
    value: "andrea.hedley@moneyhub.com"
  }]
});
```

Fetch a SCIM user.

```javascript
const user = await moneyhub.getSCIMUser({
  userId: "userId"
});
```

### Data API

#### `getAccounts`

Get all accounts for a user. This function uses the scope `accounts:read`.

```javascript
const queryParams = { limit: 10, offset: 5 , showTransacionData: false, showPerformanceScore: true};
const accounts = await moneyhub.getAccounts({
  userId: "userId",
  params: queryParams,
}, options);
```

#### `getAccountsWithDetails`

Get all accounts for a user including extra details (sort code, account number, account holder name). This function uses the scopes `accounts:read accounts_details:read`.

```javascript
const queryParams = { limit: 10, offset: 5 };
const accounts = await moneyhub.getAccountsWithDetails({
  userId: "userId",
  params: queryParams,
}, options);
```

#### `getAccountsList`

Similar to getAccounts method, however this method does not return `transactionData` and `performanceScore` by default meaning data can be retrieved more quickly. These fields can still be returned on from this method by using `showTransacionData` and `showPerformanceScore` query params. This function uses the scope `accounts:read`.

```javascript
const queryParams = { limit: 10, offset: 5 , showTransacionData: false, showPerformanceScore: true};
const accounts = await moneyhub.getAccountsList({
  userId: "userId",
  params: queryParams,
}, options);
```

#### `getAccountsListWithDetails`

Similar to getAccountsWithDetails method, however this method does not return `transactionData` and `performanceScore` by default meaning data can be retrieved more quickly. These fields can still be returned on from this method by using `showTransacionData` and `showPerformanceScore` query params. This function uses the scopes `accounts:read accounts_details:read`.

```javascript
const queryParams = { limit: 10, offset: 5 };
const accounts = await moneyhub.getAccountsListWithDetails({
  userId: "userId",
  params: queryParams,
}, options);
```

#### `getAccount`

Get a single account for a user by the accountId. This function uses the scope `accounts:read`.

```javascript
const account = await moneyhub.getAccount({
  userId: "userId",
  accountId: "accountId",
}, options);
```

#### `getAccountWithDetails`

Get a single account for a user by the accountId including extra details (sort code, account number, account holder name). This function uses the scope `accounts:read accounts_details:read`.

```javascript
const account = await moneyhub.getAccountWithDetails({
  userId: "userId",
  accountId: "accountId",
}, options);
```

#### `getAccountBalances`

Get account balances for a user. This function uses the scope `accounts:read`.

```javascript
const account = await moneyhub.getAccountBalances({
  userId: "userId",
  accountId: "accountId",
}, options);
```

#### `getAccountHoldings`

Get account holdings for a user. This function uses the scope `accounts:read`.

```javascript
const account = await moneyhub.getAccountHoldings({
  userId: "userId",
  accountId: "accountId",
}, options);
```

#### `getAccountHoldingsWithMatches`

Get account holdings with ISIN codes matchers for a user. This function uses the scope `accounts:read`.

```javascript
const account = await moneyhub.getAccountHoldingsWithMatches({
  userId: "userId",
  accountId: "accountId",
}, options);
```

#### `getAccountHolding`

Get a single holding from a user's account. This function uses the scope `accounts:read`.

```javascript
const account = await moneyhub.getAccountHolding({
  userId: "userId",
  accountId: "accountId",
  holdingId: "holdingId",
}, options);
```

#### `getAccountCounterparties`

Get account counterparties for a user. This function uses the scope `accounts:read transactions:read`.

```javascript
const account = await moneyhub.getAccountCounterparties({
  userId: "userId",
  accountId: "accountId",
  params: {
    counterpartiesVersion: "v3",
  },
}, options);
```

#### `getAccountRecurringTransactions`

Get account recurring transactions for a user. This function uses the scope `accounts:read transactions:read`.

```javascript
const account = await moneyhub.getAccountRecurringTransactions({
  userId: "userId",
  accountId: "accountId",
}, options);
```

#### `getAccountStandingOrders`

Get the standing orders for an account. This function uses the scope `standing_orders:read` and a connection with `ReadStandingOrdersBasic` permission.

```javascript
const standingOrders = await moneyhub.getAccountStandingOrders({
  userId: "userId",
  accountId: "accountId",
}, options);
```

#### `getAccountStandingOrdersWithDetail`

Get the standing orders with detail (payee information) for an account. This function uses the scope `standing_orders_detail:read` and a connection with `ReadStandingOrdersDetail` permission.

```javascript
const standingOrders = await moneyhub.getAccountStandingOrdersWithDetail({
  userId: "userId",
  accountId: "accountId",
}, options);
```

#### `getAccountStatements`

Get the statements for an account. This function uses the scope `statements_basic:read` and a connection with `ReadStatementsBasic` permission.

```javascript
const statements = await moneyhub.getAccountStatements({
  userId: "userId",
  accountId: "accountId",
}, options);
```

#### `getAccountStatementsWithDetail`

Get the statements with detail for an account. This function uses the scope `statements_detail:read` and a connection with `ReadStatementsDetail` permission.

```javascript
const statements = await moneyhub.getAccountStatementsWithDetail({
  userId: "userId",
  accountId: "accountId",
}, options);
```

#### `getStandardFinancialStatements`

List standard financial statement reports for a user (Money Advice Service schema metadata). Uses the scope `standard_financial_statement:read`.

```javascript
const statements = await moneyhub.getStandardFinancialStatements({
  userId: "userId",
  params: {limit: 10, offset: 0},
}, options);
```

#### `getStandardFinancialStatement`

Get a single standard financial statement report by id. Uses the scope `standard_financial_statement:read`.

```javascript
const statement = await moneyhub.getStandardFinancialStatement({
  userId: "userId",
  reportId: "reportId",
}, options);
```

#### `createAccount`

Create a manual account for a user. This function uses the scopes `accounts:read accounts:write:all`

```javascript
const account = await moneyhub.createAccount({
  userId: "userId",
  account: {
    accountName: "Account name",
    providerName: "Provider name",
    type: "cash:current",
    accountType: "personal",
    balance: {
      date: "2018-08-12",
      amount: {
        value: 300023,
      },
    },
  },
}, options);
```

#### `deleteAccount`

Delete a manual account for a user. This function uses the scope `accounts:write:all`

```javascript
const result = await moneyhub.deleteAccount({
  userId: "userId",
  accountId: "accountId",
}, options);
```

#### `addAccountBalance`

Add a balance to a manual account. This function uses the scope `accounts:read accounts:write:all`

```javascript
const result = await moneyhub.addAccountBalance({
  userId: "userId",
  accountId: "accountId",
  balance: {
    amount: {
      value: 123
    },
    date: "2022-01-01",
  }
}, options);
```

#### `updateAccount`

Update manual account. This function uses the scope `accounts:read accounts:write:all`

```javascript
const result = await moneyhub.updateAccount({
  userId: "userId",
  accountId: "accountId",
  account: {
    accountName: "accountName",
    providerName: "providerName"
    details: {}
  }
}, options);
```

#### `getTransactions`

Get all transactions for a user that have been enhanced with our data-enrichment engine. This function uses the scope `transactions:read:all`..

Set `includeGeotags: true` to also request the `geotags:read` scope, which adds `cardPresent` and `geotags` to each transaction. Your API client must have this scope enabled.

```javascript
const queryParams = { limit: 10, offset: 5 };
const transactions = await moneyhub.getTransactions({
  userId: "userId",
  params: queryParams,
  includeGeotags: true,
}, options);
```

#### `getTransaction`

Get a transaction by ID for a user that has been enhanced with our data-enrichment engine. This function uses the scope `transactions:read:all`..

Set `includeGeotags: true` to also request the `geotags:read` scope, which adds `cardPresent` and `geotags` to the transaction. Your API client must have this scope enabled.

```javascript
const transactions = await moneyhub.getTransaction({
  userId: "userId",
  transactionId: "transactionId",
  includeGeotags: true,
}, options);
```

#### `getUnenrichedTransactions`

Get all unenriched transactions for a user. This function uses the scope `transactions_unenriched:read:all`..

```javascript
const queryParams = { limit: 10, offset: 5 };
const transactions = await moneyhub.getUnenrichedTransactions({
  userId: "userId",
  params: queryParams,
}, options);
```

#### `getUnenrichedTransaction`

Get an unenriched transaction by ID for a user. This function uses the scope `transactions_unenriched:read:all`..

```javascript
const transactions = await moneyhub.getUnenrichedTransaction({
  userId: "userId",
  transactionId: "transactionId",
}, options);
```

#### `updateTransaction`

Update a transaction by ID for a user. This function uses the scopes `transactions:read:all transactions:write:all`..

```javascript
const transactions = await moneyhub.updateTransaction({
  userId: "userId",
  transactionId: "transactionId",
  transaction: {
    amount: {
      value: 10,
    },
  },
}, options);
```

#### `addTransaction`

Add a transaction for a user. Please note, transaction must belong to an account that is transaction-able. This function uses the scopes `transactions:read:all transactions:write:all`..

```javascript
const transactions = await moneyhub.addTransaction({
  userId: "userId",
  transaction: {
    amount: {
      value: 10,
    },
  },
}, options);
```

#### `addTransactions`

Add up to 50 transactions for a user. Please note, transaction must belong to an account that is transaction-able. This function uses the scopes `transactions:read:all transactions:write:all`.

```javascript
const transactions = await moneyhub.addTransactions({
  userId: "userId",
  transactions: [
    {
      amount: {
        value: 10,
      },
    },
    {
      amount: {
        value: 25,
      },
    },
  ],
  params: {
    categorise: true, // optional - enable categorisatio for transactions
  },
}, options);
```

#### `deleteTransaction`

Delete a transaction for a user. This function uses the scopes `transactions:write:all`..

```javascript
const result = await moneyhub.deleteTransaction({
  userId: "userId",
  id: "transactionId",
}, options);
```

#### `getBeneficiaries`

Get all beneficiaries for a user. This function uses the scope `beneficiaries:read`

```javascript
const queryParams = { limit: 10, offset: 5 };
const beneficiaries = await moneyhub.getBeneficiaries({
  userId: "userId",
  params: queryParams,
}, options);
```

#### `getBeneficiariesWithDetail`

Get all beneficiaries for a user, including beneficiary detail. This function uses the scope `beneficiaries_detail:read`

```javascript
const queryParams = { limit: 10, offset: 5 };
const beneficiaries = await moneyhub.getBeneficiariesWithDetail({
  userId: "userId",
  params: queryParams,
}, options);
```

#### `getBeneficiary`

Get a beneficiary for a user. This function uses the scope `beneficiaries:read`

```javascript
const beneficiary = await moneyhub.getBeneficiary({
  userId: "userId",
  id: "beneficiaryId",
}, options);
```

#### `getBeneficiaryWithDetail`

Get a beneficiary for a user, including beneficiary detail. This function uses the scope `beneficiaries_detail:read`

```javascript
const beneficiary = await moneyhub.getBeneficiaryWithDetail({
  userId: "userId",
  id: "beneficiaryId",
}, options);
```

#### `addFileToTransaction`

Add an attachment to a transaction. This call requires an access token with a scope that allows it to read and write transactions. The third parameter must be a stream, and the size of the file being uploaded can be of max size 10MB.

```javascript
const file = await money.addFileToTransaction({
  userId: "userId",
  transactionId: "transactionId",
  fileName: "file-name",
  fileData: fs.createReadStream("path/to/file.png"),
}, options);
```

#### `getTransactionFiles`

Get all attachments associated with a transaction. This call requires an access token with a scope that allows it to read transactions.

```javascript
const files = await money.getTransactionFiles({
  userId: "userId",
  transactionId: "transactionId",
}, options);
```

#### `getTransactionFile`

Get an attachment associated with a transaction. This call requires an access token with a scope that allows it to read transactions.

```javascript
const files = await money.getTransactionFile({
  userId: "userId",
  transactionId: "transactionId",
  fileId: "fileId",
}, options);
```

#### `deleteTransactionFile`

Delete an attachment associated with a transaction. This call requires an access token with a scope that allows it to read and write transactions.

```javascript
await money.deleteTransactionFile({
  userId: "userId",
  transactionId: "transactionId",
  fileId: "fileId",
}, options);
```

#### `splitTransaction`

Split up a transaction into different categories and/or projects.

```javascript
const splits = await moneyhub.splitTransaction({
  userId: "userId",
  transactionId: "transactionId",
  splits: [
    {
      categoryId: "std:5a7ff1f3-cd2c-4676-a368-caf09f2ca35a",
      description: "Split 1",
      amount: -6000,
    },
    {
      categoryId: "std:eac238ec-3899-49ff-8cce-e3b9f4b1aede",
      description: "Split 2",
      amount: -4000,
    },
  ],
}, options);
```

#### `getTransactionSplits`

Get a transactions splits.

```javascript
const splits = await moneyhub.getTransactionSplits({
  userId: "userId",
  transactionId: "transactionId",
}, options);
```

#### `patchTransactionSplit`

Update a transaction's split's description, categoryId or projectId.

```javascript
const splits = await moneyhub.patchTransactionSplit({
  userId: "userId",
  transactionId: "transactionId",
  split: {
    description: "New description",
  },
}, options);
```

#### `deleteTransactionSplits`

Delete a transaction's splits and merge them back together.

```javascript
const splits = await moneyhub.deleteTransactionSplits({
  userId: "userId",
  transactionId: "transactionId",
}, options);
```

#### `getOsipAccounts`

Get all accounts for a user. This function uses the scope `osip:read`.

```javascript
const queryParams = { limit: 10, offset: 5 };
const accounts = await moneyhub.getOsipAccounts({
  userId: "userId",
  params: queryParams,
});
```

#### `getOsipAccount`

Get an account for a user. This function uses the scope `osip:read`.

```javascript
const account = await moneyhub.getOsipAccount({
  userId: "userId",
  accountId: "accountId",
});
```

#### `getOsipAccountHoldings`

Get account holdings for an account. This function uses the scope `osip:read`.

```javascript
const queryParams = { limit: 10, offset: 5 };
const holdings = await moneyhub.getOsipAccountHoldings({
  userId: "userId",
  accountId: "accountId",
  params: queryParams,
});
```

#### `getOsipAccountTransactions`

Get account transactions. This function uses the scope `osip:read`.

```javascript
const queryParams = { limit: 10, offset: 5 };
const transactions = await moneyhub.getOsipAccountTransactions({
  userId: "userId",
  accountId: "accountId",
  params: queryParams,
});
```

#### `getGlobalCounterparties`

Get global counterparties.

```javascript
const accounts = await moneyhub.getGlobalCounterparties();
```

#### `categoriseTransactions`

Returns categories for a given list of transactions. This function uses the scope `categorisation`.

```javascript
const data = await moneyhub.categoriseTransactions({
    accountId: "b72f2a5d-c43f-4db1-8143-6f6682ac132c",
    accountType: "cash",
    transactions: [
      {
        id: "b72f2a5d-c43f-4db1-8143-6f6682ac132c",
        description: "Amazon",
        amount: {
          value: -3000,
        },
        date: "2025-05-02T15:50:19.603Z",
        proprietaryTransactionCode: "DEBIT",
        merchantCategoryCode: "OT42"
      },
    ],
  })
```

#### `getCategories`

Get all categories for a user. This function uses the scope `categories:read`.

```javascript
const categories = await moneyhub.getCategories({
  userId: "userId",
  params: {
    type: "personal", // optional personal|business
  },
}, options);
```

#### `getCategory`

Get a single category for a user. This function uses the scope `categories:read`.

```javascript
const category = await moneyhub.getCategory({
  userId: "userId",
  categoryId: "categoryId",
}, options);
```

#### `getCategoryGroups`

Get all category groups for a user. This function uses the scope `categories:read`.

```javascript
const categoryGroups = await moneyhub.getCategoryGroups({
  userId: "userId",
  params: {
    type: "personal", // optional personal|business
  },
}, options);
```

#### `getStandardCategories`

Get standard categories.

```javascript
const categories = await moneyhub.getStandardCategories({
  params: {
    type: "personal", // optional personal|business|all
  },
}, options);
```

#### `getStandardCategoryGroups`

Get standard categories.

```javascript
const categoryGroups = await moneyhub.getStandardCategoryGroups({
  params: {
    type: "personal", // optional personal|business|all
  },
}, options);
```

#### `createCustomCategory`

Create a custom category. This function uses the scopes `categories:read categories:write`.

```javascript

const category = await moneyhub.createCustomCategory({
  userId: "userId",
  category: {
    group: "group:1"
    name: "custom-category",
    },
  }, options)
```

### Spending analysis

#### `getSpendingAnalysis`

This method returns the spending analysis for the given dates. This function uses the scope `spending_analysis:read`

```javascript
const projects = await moneyhub.getSpendingAnalysis({
  userId: "userId",
  dates: [
    {
      name: "currentMonth",
      from: "2018-10-01",
      to: "2018-10-31",
    },
    {
      name: "previousMonth",
      from: "2018-09-01",
      to: "2018-09-30",
    },
  ],
  accountIds: ["ac9bd177-d01e-449c-9f29-d3656d2edc2e"], // optional
  categoryIds: ["std:338d2636-7f88-491d-8129-255c98da1eb8"], // optional
}, options);
```

### Projects

#### `getProjects`

This method returns a list of projects. This function uses the scope `projects:read`

```javascript
const projects = await moneyhub.getProjects({
  userId: "userId",
  params: {
    limit: "limit", // optional
    offset: "offset", // optional
  }, // optional
}, options);
```

#### `getProject`

Get a single project for a user by the projectId. This function uses the scope `projects:read`.

```javascript
const project = await moneyhub.getProject({
  userId: "userId",
  projectId: "projectId",
}, options);
```

#### `addProject`

Create a new project for a user. This function uses the scope `projects.write`. This will return the new project.

```javascript
const project = await moneyhub.addProject({
  userId: "userId",
  project: {
    name: "Project Name",
    accountIds: "id1,id2", // comma-separated list of account IDs
    type: "PropertyProject",
  },
}, options);
```

#### `updateProject`

Update a project for a user. This function uses the scope `projects.write`. This will return the newly updated project.

```javascript
const project = await moneyhub.updateProject({
  userId: "userId",
  projectId: "projectId",
  project: {
    name: "Updated Project Name",
    accountIds: "id1,id2", // comma-separated list of account IDs
    type: "PropertyProject",
    archived: false,
  },
}, options);
```

#### `deleteProject`

Delete a project for a user given a project ID. This function uses the scope `projects.delete`.

```javascript
const result = await moneyhub.deleteProject({
  userId: "userId",
  projectId: "projectId",
});
```

### Tax Return

#### `getTaxReturn`

Get a tax return object for a subset of transactions. This makes use of the `enhancedCategories` on transactions. This functions uses the scope `tax:read`

```javascript
const result = await moneyhub.getTaxReturn({
  userId: "userId",
  params: {
    startDate: "2020-01-01",
    endDate: "2020-02-01",
    accountId: "accountId",
    projectId: "projectId",
  },
}, options);
```

### Payments

#### `getPaymentAuthorizeUrl`

This is a helper function that returns an authorize url to authorize a payment to the payee with the bank selected. This function uses the following scope with the value of the bankId provided `payment openid id:${bankId}`. It also requires the authentication to be `client_secret_jwt` or `private_key_jwt`.

```javascript
const url = await moneyhub.getPaymentAuthorizeUrl({
  bankId: "Bank id to authorise payment from", // required
  payeeId: "Id of payee", // required or payee
  payee: "Details of payee to create", // required or payeeId
  payeeType: "Payee type [api-payee|mh-user-account]", // optional - defaults to api-payee
  payerType: "Payer type [mh-user-account | api-payer]", // required only if payerId or payer is used
  payerId: "Id of payer", // required only if payerType is defined as mh-user-account
  payer: "Details of payer to use", // required if using api-payer for payerType
  amount: "Amount in pence to authorize payment",
  payeeRef: "Payee reference",
  payerRef: "Payer reference",
  payerName: "Payer Name", // optional
  payerEmail: "Payer Email", // optional
  state: "your state value",
  nonce: "your nonce value", // optional
  context: "Payment context [Other,BillPayment,PartyToParty]", // optional - defaults to PartyToParty
  userId: "Moneyhub API User ID you wish to attach to the payment", // optional
  claims: claimsObject, // optional
});

// Scope used with the bankId provided
const scope = `payment openid id:${bankId}`;

// Default claims if none are provided
const defaultClaims = {
  id_token: {
    "mh:con_id": {
      essential: true,
    },
    "mh:payment": {
      essential: true,
      value: {
        amount,
        payeeRef,
        payerRef,
        payeeId,
        payeeType,
        payerId,
        payerType,
        payerName,
        payerEmail,
      },
    },
  },
};
```

#### `getReversePaymentAuthorizeUrl`

This is a helper function that returns an authorize url to authorize a reverse payment for a payment that is reversible. This function uses the following scope with the value of the bankId provided `reverse_payment openid id:${bankId}`. It also requires the authentication to be `client_secret_jwt` or `private_key_jwt`.

```javascript
const url = await moneyhub.getReversePaymentAuthorizeUrl({
  bankId: "Bank id to authorise payment from",
  paymentId: "Id of payment to reverse",
  state: "your state value",
  amount: "reverse payment amount" // optional
  nonce: "your nonce value", // optional
  claims: claimsObject, // optional
  payerType: "Payer type [mh-user-account | api-payer]", // required only if payerId or payer is used
  payerId: "payer id that will make the payment", // required if using mh-user-account for payerType
  payer: "Details of payer to use", // required if using api-payer for payerType
})

// Scope used with the bankId provided
const scope = `reverse_payment openid id:${bankId}`

// Default claims if none are provided
const defaultClaims = {
  id_token: {
    "mh:con_id": {
      essential: true,
    },
    "mh:payment": {
      essential: true,
    },
    "mh:reversePayment": {
      essential: true,
      value: {
        paymentId
      },
    },
  },
}
```

#### `addPayee`

This method will add a Payee. This will return an id that it is
required to be used as `payeeId` when initiating a payment. This function uses the scope `payee:create`

```javascript
const payee = await moneyhub.addPayee({
  accountNumber: "your account number",
  sortCode: "your sort code",
  name: "name of Payee",
  externalId: "your external id",
});
```

#### `getPayees`

This method returns a list of registered payees. This function uses the scope `payee:read`

```javascript
const payees = await moneyhub.getPayees({
  limit: "limit", // optional
  offset: "offset", // optional
  userId: "user-id", // optional
  hasUserId: true, // optional
});
```

#### `getPayee`

Get a single registered payee by id. This function uses the scope `payee:read`.

```javascript
const payee = await moneyhub.getPayee({
  id: "payee-id",
});
```

Example script: `node examples/payments/get-payee.js -i payee-id`.

#### `getPayments`

This method returns a list of initiated payments. This function uses the scope `payment:read`

```javascript
const payments = await moneyhub.getPayments({
  limit: "limit", // optional
  offset: "offset", // optional
  userId: "user-id", // optional
  payeeId: "payee-id", // optional
  startDate: "2020-01-01", // optional
  endDate: "2020-12-31", // optional
});
```

#### `getPayment`

Get a single payment by its id . This function uses the scope `payment:read`

```javascript
const paymentData = await moneyhub.getPayment({
  id: "payment-id",
});
```

#### `getPaymentFromIDToken`

When a payment flow is completed and you call `exchangeCodeForTokens`
you will receive back an ID Token that contains the payment id. This is a utility function to get the payment data using the id in the ID Token.

```javascript
const paymentData = await moneyhub.getPaymentFromIDToken({
  idToken: "eyJhbGciOiJSUz...",
});
```

#### `addPayLink`

Create a pay-link for dynamically created party-to-party payments using your custom themed widget. This function uses the scope `pay_link:create`. You will receive back the pay-link details as well as the pay-link id in the response. With that id you can then render the widget i.e. https://identity.moneyhub.co.uk/widget-pages/widget-id#payLinkId=pay-link-id

```javascript
const paymentData = await moneyhub.addPayLink({
  widgetId: "Id of the pay-link widget used to render the payment" // required
  payee: "Details of payee to create", // required or payeeId
  payerId: "Id of payer", // required or payee
  amount: "Amount in pence to authorize payment", // required
  reference: "Payee reference", // required
  expiresAt: "ISO Date-time string for pay-link expiry", // optional
  endToEndId: "Unique identifier relevant to the transaction", // optional
  useOnce: "Boolean to indicate if the pay-link can only be consumed once." // optional
});
```

#### `getPayLink`

Get a single pay-link by its id. This function uses the scope `pay_link:read`.

```javascript
const paymentData = await moneyhub.getPayLink({
  id: "Id of the pay-link"
});
```

#### `getPayLinks`

This method returns a list of created pay-links. This function uses the scope `pay_link:read`

```javascript
const payments = await moneyhub.getPayLinks({
  limit: "limit", // optional
  offset: "offset", // optional
  payeeId: "payee-id", // optional
  widgetId: "widget-id", // optional
});
```

### Standing Orders

#### `getStandingOrderAuthorizeUrl`

This is a helper function that returns an authorize url to authorize a standng order to the payee with the bank selected. This function uses the following scope with the value of the bankId provided `standing_orders:create openid id:${bankId}`. It also requires the authentication to be `client_secret_jwt` or `private_key_jwt`.

```javascript
const url = await moneyhub.getStandingOrderAuthorizeUrl({
  bankId: "Bank id to authorise payment from", // required
  payeeId: "Id of payee", // required or payee
  payee: "Details of payee to create", // required or payeeId
  payeeType: "Payee type [api-payee|mh-user-account]", // optional - defaults to api-payee
  payerId: "Id of payer", // required only if payerType is defined
  payerType: "Payer type [mh-user-account]", // required only if payerId is used
  reference: "The reference for standing order",
  frequency: {
    repeat: "The frequency to repeat the standing order [Daily,Weekly,Monthly]",
    day: "The number of the day on which to repeat the payment", // required if repeat is Weekly or Monthly
    week: "The number of the week on which to repeat the payment",
    onlyWorkDays: "Specifies whether the payment should only be made on working days",
  }
  numberOfPayments: "The number of payments to complete the standing order", // required if finalPaymentDate is not specified
  firstPaymentAmount: "Amount in pence for the first payment",
  recurringPaymentAmount: "Amount in pence for all repeating payments", // optional when it is the same as the first amount
  finalPaymentAmount: "Amount in pence for the final payment", // optional when it is the same as the first amount
  currency: "The currency code for the standing order amount [GBP]",
  firstPaymentDate: "The date to make the first payment", // should be in an international format, e.g. 15-MAR-2021 or ISO date
  recurringPaymentDate: "The date to make the first repeating payment",
  finalPaymentDate: "The date to make the final payment", // required if numberOfPayments is not specified
  state: "your state value",
  nonce: "your nonce value", // optional
  context: "Payment context [Other,BillPayment,PartyToParty]", // optional - defaults to PartyToParty
  claims: claimsObject, // optional
})

// Scope used with the bankId provided
const scope = `standing_orders:create openid id:${bankId}`

// Default claims if none are provided
const defaultClaims = {
  id_token: {
    "mh:con_id": {
      essential: true,
    },
    "mh:standing_order": {
      essential: true,
      value: {
        payeeId,
        payeeType,
        payerId,
        payerType,
        reference,
        frequency,
        numberOfPayments,
        firstPaymentAmount,
        recurringPaymentAmount,
        finalPaymentAmount,
        currency,
        firstPaymentDate,
        recurringPaymentDate,
        finalPaymentDate,
        context,
      },
    },
  },
}
```

#### `getStandingOrders`

This method returns a list of initiated standing orders. This function uses the scope `payment:read`

```javascript
const standingOrders = await moneyhub.getStandingOrders({
  limit: "limit", // optional
  offset: "offset", // optional
  userId: "user-id", // optional
  payeeId: "payee-id", // optional
  startDate: "2020-01-01", // optional
  endDate: "2020-12-31", // optional
});
```

#### `getStandingOrder`

Get a single standing order request by its id. This function uses the scope `payment:read`

```javascript
const standingOrder = await moneyhub.getStandingOrder({
  id: "standing-order-id",
});
```

### Recurring Payments (VRP)

#### `getRecurringPaymentAuthorizeUrl`

This is a helper function that returns an authorize url to authorize a recurring payment with the selected bank. This function uses the following scope with the value of the bankId provided `recurring_payment:create openid id:${bankId}`. It also requires the authentication to be `client_secret_jwt` or `private_key_jwt`.

```javascript
const url = await moneyhub.getRecurringPaymentAuthorizeUrl({
  bankId: "Bank id to authorise payment from",
  payeeId: "Id of payee", // required or payee
  payee: "Details of payee to create", // required or payeeId
  payeeType: "Payee type [api-payee|mh-user-account]", // optional - defaults to api-payee
  payerId: "Id of payer", // requird only if payerType is defined
  payerType: "Payer type [mh-user-account]", // required only if payerId is used
  reference: "The reference for recurring payment",
  validFromDate: "The date from which the authorisation is effective", // should be in an international format, e.g. 15-MAR-2021 or ISO date
  validToDate: "The date to which the authorisation is effective", // should be in an international format, e.g. 15-MAR-2021 or ISO date
  maximumIndividualAmount: "The maimum single amount that will be allowed", // the valid in whole minor units (i.e. pence)
  currency: "The currency code for the maxiumum recurring payment amount [GBP]",
  periodicLimits: [
    {
      amount: "The maximum amount for this recurring payment limit", // the valid in whole minor units (i.e. pence)
      currency: "The currency code for this recurring payment limit [GBP]",
      periodType:
        "The period over which the limit is effective [Day, Week, Fortnight, Month, Half-year, Year]",
      periodAlignment:
        "Specifies whether the period starts on the date of consent creation or lines up with a calendar [Consent, Calendar]",
    },
  ],
  type: [
    "Sweeping", // Specifies that the recurring payment is for the purpose of sweeping payments
    "Other", // Specifies that the recurring payment is for other payments of another purpose
    "cvrp", // Specifies that the recurring payment is a commercial variable recurring payment
  ],
  context: "Payment context [Other,BillPayment,PartyToParty]", // optional - defaults to PartyToParty
  state: "your state value",
  nonce: "your nonce value", // optional
  claims: claimsObject, // optional
});

// Scope used with the bankId provided
const scope = `recurring_payment:create openid id:${bankId}`;

// Default claims if none are provided
const defaultClaims = {
  id_token: {
    "mh:con_id": {
      essential: true,
    },
    "mh:recurring_payment": {
      essential: true,
      value: {
        payeeId,
        payeeType,
        payerId,
        payerType,
        reference,
        validFromDate,
        validToDate,
        maximumIndividualAmount,
        currency,
        periodicLimits,
        type,
        context,
      },
    },
  },
};
```

Example script: `node examples/recurring-payments/get-authorization-url.js --type cvrp --payee-id payee-id --bank-id bank-id`. Omit `--type` for a sweeping consent.

#### `getRecurringPayments`

This method returns a list of initiated recurring payment consents. This function uses the scope `recurring_payment:read`

```javascript
const recurringPayments = await moneyhub.getRecurringPayments({
  limit: "limit", // optional
  offset: "offset", // optional
  userId: "user-id", // optional
  payeeId: "payee-id", // optional
  startDate: "2020-01-01", // optional
  endDate: "2020-12-31", // optional
});
```

#### `getRecurringPayment`

This method gets a recurring payment consent. This function uses the scope `recurring_payment:create`

```javascript
const recurringPayment = await moneyhub.getRecurringPayment({
  recurringPaymentId: "Id of the recurring payment consent",
});
```

#### `makeRecurringPayment`

This method creates a payment using the recurring payment consent. This function uses the scope `recurring_payment:create`

```javascript
const recurringPayment = await moneyhub.makeRecurringPayment({
  recurringPaymentId: "Id of the recurring payment consent",
  payment: {
    payeeId: "payee-id", // optional
    amount: 200,
    payeeRef: "Payee ref",
    payerRef: "Payer ref",
  },
});
```

#### `revokeRecurringPayment`

This method revokes a recurring payment consent. This function uses the scope `recurring_payment:create`

```javascript
const revokedRecurringPayment = await moneyhub.revokeRecurringPayment({
  recurringPaymentId: "Id of the recurring payment consent",
});
```

#### `confirmFundsForRecurringPayment`

Confirm that funds are available for a payment under an existing recurring payment consent. This function uses the scope `recurring_payment:funds_confirmation`.

```javascript
const fundsConfirmation = await moneyhub.confirmFundsForRecurringPayment({
  recurringPaymentId: "Id of the recurring payment consent",
  fundsConfirmation: {
    amount: "10.00",
    currency: "GBP",
  },
});
```

Example script: `node examples/recurring-payments/confirm-funds.js -i recurring-payment-id -a 10.00`.

#### `getRegularTransactions`

Get all the regular transactions for a user, there is an option to pass an account ID as a parameter as a filter. This function uses the scope `accounts:read`, `transactions:read:all` and `regular_transactions:read`

```javascript
const queryParams = { accountID };
const regulartransactions = await moneyhub.getRegularTransactions({
  userId: "userId",
  params: queryParams,
}, options);
```

### Rental records

#### `getRentalRecords`

This method will return the rental record for the user. Requires the scope `rental_records:read`.

```javascript
const getRentalRecordResponse = await moneyhub.getRentalRecords({
  userId: "user-id",
}, options);
const rentalRecord = getRentalRecordResponse.data[0];
```

#### `createRentalRecord`

This method will create a rental record for the user. Requires the scope `rental_records:write`. Please note only one rental record can exist for a user.

```javascript
const createRentalRecordResponse = await moneyhub.createRentalRecord({
  userId: "user-id",
  rentalData: {
    title: "Title",
    firstName: "firstName",
    lastName: "lastName",
    birthdate: "2000-11-19",
    addressLine1: "First address line",
    addressLine2: "Second address line", // optional
    addressLine3: "Third address line", // optional
    addressLine4: "Fourth address line", // optional
    postalCode: "CA12345",
    tenancyStartDate: "2020-11-19",
    rentalAmount: {
      value: 10000,
    },
    rentalFrequency: "monthly",
  },
}, options);
const createdRentalRecord = createRentalRecordResponse.data;
```

#### `deleteRentalRecord`

This method deletes the rental record for a user.

```javascript
await moneyhub.deleteRentalRecord({
  userId: "user-id",
  rentalId: "rental-id",
}, options);
```

### Spending Goals

#### `createSpendingGoal`

This method will create a single spending goal for the user. Requires the scopes`spending_goals:read` and `spending_goals:write:all`.

```javascript
const spendingGoal = await moneyhub.createSpendingGoal({
  categoryId: "std:all",
  amount: { value: 200 },
  periodStart: "20",
  periodType: "monthly",
  userId: "user-id",
}, options);
```

#### `getSpendingGoals`

This method will return the spending goals for the user. Requires the scope `spending_goals:read`.

```javascript
const spendingGoals = await moneyhub.getSpendingGoals({
  userId: "user-id",
  limit: 1,
  offset: 0,
}, options);
const spendingGoal = spendingGoals.data[0];
```

#### `getSpendingGoal`

This method will return the specified spending goal for the user. Requires the scope `spending_goals:read`.

```javascript
const spendingGoals = await moneyhub.getSpendingGoal({
  userId: "user-id",
  goalId: "goal-id",
}, options);
```

#### `updateSpendingGoal`

This method will update the specified spending goal for the user. Requires the scopes `spending_goals:read` and `spending_goals:write`.

```javascript
const spendingGoals = await moneyhub.updateSpendingGoal({
  userId: "user-id",
  goalId: "goal-id",
  categoryId: "id",
  amount: { value: 302 },
}, options);
```

#### `deleteSpendingGoal`

This method will delete the specified spending goal for the user. Requires the scope `spending_goals:write:all`.

```javascript
const spendingGoals = await moneyhub.deleteSpendingGoal({
  userId: "user-id",
  goalId: "goal-id",
}, options);
```

### Savings Goals

#### `createSavingsGoal`

This method will create a single savings goal for the user. Requires the scopes`savings_goals:read` and `savings_goals:write:all`.

```javascript
const savingsGoal = await moneyhub.createSavingsGoal({
  name: "savings",
  amount: { value: 200 },
  imageUrl: "https://myimage.com",
  notes: "lots'o'money",
  userId: "user-id",
  accounts: [{ id: "1234" }],
}, options);
```

#### `getSavingsGoals`

This method will return the savings goals for the user. Requires the scope `savings_goals:read`.

```javascript
const savingsGoals = await moneyhub.getSavingsGoals({
  userId: "user-id",
  limit: 1,
  offset: 0,
}, options);
const savingsGoal = savingsGoals.data[0];
```

#### `getSavingsGoal`

This method will return the specified savings goal for the user. Requires the scope `savings_goals:read`.

```javascript
const savingsGoals = await moneyhub.getSavingsGoal({
  userId: "user-id",
  goalId: "goal-id",
}, options);
```

#### `updateSavingsGoal`

This method will update the specified savings goal for the user. Requires the scopes `savings_goals:read` and `savings_goals:write`.

```javascript
const savingsGoals = await moneyhub.updateSavingsGoal({
  userId: "user-id",
  goalId: "goal-id",
  name: "new-name",
  amount: { value: 302 },
  accounts: [{ id: "1234" }],
}, options);
```

#### `deleteSavingsGoal`

This method will delete the specified savings goal for the user. Requires the scope `savings_goals:write:all`.

```javascript
const savingsGoals = await moneyhub.deleteSavingsGoal({
  userId: "user-id",
  goalId: "goal-id",
}, options);
```

#### `createResellerCheckRequest`

This method will create a reseller check for verifying 4th party compliance. Requires the scope `reseller:create`.

```javascript
const resellerCheck = await moneyhub.createResellerCheckRequest({
  companyRegistrationNumber: "AB123456",
  telephone: "1234678"
  email: "email@email.com"
}, options);
```

#### `getConsentHistory`

Get consent history for the API client, optionally filtered by user. This function uses the scope `consent_history:read`.

```javascript
const consentHistory = await moneyhub.getConsentHistory({
  limit: 10, // optional
  offset: 0, // optional
  userId: "user-id", // optional
});
```

Example script: `node examples/consent-history/get-history.js -u user-id`.

### CAAS API

The CAAS (Categorisation as a Service) API provides advanced transaction enrichment, categorisation, and management capabilities. All CAAS endpoints use dedicated scopes prefixed with `caas:`.

#### `caasEnrichTransactions`

Enrich transactions with detailed categorisation, counterparty information, and geolocation data. This function uses the scope `caas:transactions:write`.

```javascript
const transactions = [
  {
    userId: "0a1327eb-26b9-4abc-b932-ff61cb27b227",
    accountId: "10ed62b0-05f7-4a24-8ed1-0c503fc58924",
    transactionId: "a8b7c6d5-e4f3-2a1b-3c4d-5e6f7a8b9c01",
    accountType: "cash",
    txCode: "",
    date: "2025-12-01T00:00:00.000Z",
    status: "posted",
    description: "Tesco Milton Keynes",
    amount: -125.67,
    currency: "GBP",
    merchantCategoryCode: "5411",
    cardPresent: true,
  },
];

const result = await moneyhub.caasEnrichTransactions({
  transactions: transactions,
}, options);
```

Example script: `node examples/caas/transactions/enrich-transactions.js` (uses a built-in example transaction).

#### `caasGetTransactions`

Get transactions from the CAAS API with optional filtering by user and limit. This function uses the scopes `caas:transactions:read caas:transaction_splits:read`. The `splits` array is included for any split transaction when the client is registered for the `caas:transaction_splits:read` scope.

```javascript
const result = await moneyhub.caasGetTransactions({
  accountId: "accountId",
  userId: "userId", // optional
  limit: 50, // optional
}, options);
```

Example script: `node examples/caas/transactions/get-transactions.js -a accountId -u userId -l 50`.

#### `caasGetEnhancedTransaction`

Retrieves Google Places–backed enhanced location and merchant data for a single CAAS transaction. Uses scope `caas:enhanced_transactions:read`. This is a premium endpoint and incurs a cost per request. Responses must not be cached or persisted when the data is sourced from Google (see API documentation).

Optional query `includeFieldTiers` controls which field sets are returned (each tier is cumulative). Allowed values: `basic` (default), `search_pro`, `search_enterprise`, `search_enterprise_plus`.

```javascript
const result = await moneyhub.caasGetEnhancedTransaction({
  accountId: "accountId",
  transactionId: "transactionId",
  includeFieldTiers: "search_pro",
}, options);
```

The response follows the usual API envelope: the enhanced transaction is `result.data` (optional `links` / `meta` may also be present).

Example script: `node examples/caas/transactions/get-enhanced-transaction.js -a accountId -t transactionId -i search_pro`.

#### `caasPatchTransaction`

Update a transaction's user-defined category via the CAAS endpoint. This function uses the scope `caas:transactions:write` and returns the updated transaction data under `data`. Pass `recategorisationType` as a query parameter: `single` (this transaction only), `future` (this transaction and future matches), or `past-and-future` (this transaction, historical matches, and future matches). Defaults to `single` when omitted.

```javascript
const result = await moneyhub.caasPatchTransaction({
  accountId: "accountId",
  transactionId: "transactionId",
  userCategoryId: "21",
  recategorisationType: "single",
}, options);
```

Example script: `node examples/caas/transactions/patch-transaction.js -a accountId -t transactionId -c 21 -r single`.

#### `caasDeleteTransaction`

Delete a transaction via the CAAS endpoint. This function uses the scope `caas:transactions:delete`.

```javascript
await moneyhub.caasDeleteTransaction({
  accountId: "accountId",
  transactionId: "transactionId",
}, options);
```

Example script: `node examples/caas/transactions/delete-transaction.js -a accountId -t transactionId`.

#### `caasPutTransactionSplits`

Create or replace all splits for a transaction. Requires between 2 and 10 splits; split amounts must sum to the parent transaction `amount`. Uses scope `caas:transaction_splits:write`. Returns the upserted splits under `data`.

```javascript
const result = await moneyhub.caasPutTransactionSplits({
  accountId: "accountId",
  transactionId: "transactionId",
  splits: [
    {amount: -40, userCategoryId: "22", description: "Food"},
    {amount: -20, userCategoryId: "44", description: "Gift"},
  ],
}, options);
```

Example script: `npm run ts-node -- examples/caas/transactions/put-transaction-splits.js -a accTestQA123 -t testQA123 -d '[{"amount":4,"userCategoryId":"2d6078a1-06db-4c9c-b559-f36cec9e4fc1","description":"Food"},{"amount":6,"userCategoryId":"22","description":"Gift"}]'` (split amounts must sum to the parent transaction amount).

#### `caasDeleteTransactionSplits`

Remove all splits from a transaction. Uses scope `caas:transaction_splits:delete`. Resolves with HTTP status `204`.

```javascript
const status = await moneyhub.caasDeleteTransactionSplits({
  accountId: "accountId",
  transactionId: "transactionId",
}, options);
```

Example script: `node examples/caas/transactions/delete-transaction-splits.js -a accountId -t transactionId`.

#### `caasGetCategories`

Get all available CAAS categories. This function uses the scope `caas:categories:read`.

```javascript
const result = await moneyhub.caasGetCategories(options);
```

Example script: `node examples/caas/categories/get-categories.js`.

#### `caasGetCategoryGroups`

Get all available CAAS category groups. This function uses the scope `caas:categories:read`.

```javascript
const result = await moneyhub.caasGetCategoryGroups(options);
```

Example script: `node examples/caas/categories/get-category-groups.js`.

#### `caasGetCustomCategories`

Get all custom categories created by a user. This function uses the scope `caas:categories:read` and returns the custom categories under `data`.

```javascript
const result = await moneyhub.caasGetCustomCategories({
  userId: "userId",
}, options);
```

Example script: `node examples/caas/custom-categories/get-custom-categories.js -u userId`.

#### `caasCreateCustomCategory`

Create a custom category for a user. This function uses the scope `caas:categories:write` and returns the created custom category under `data`. The returned `customCategoryId` can be used as the `userCategoryId` when updating a transaction via `caasPatchTransaction`. Returns a 409 if a custom category with the same name already exists for the user.

```javascript
const result = await moneyhub.caasCreateCustomCategory({
  userId: "userId",
  customCategoryName: "Coffee",
}, options);
```

Example script: `node examples/caas/custom-categories/create-custom-category.js -u userId -n "Coffee"`.

#### `caasDeleteCustomCategory`

Delete a custom category for a user. This function uses the scope `caas:categories:delete`. `categoryId` must be a valid UUID. Resolves with the HTTP status code (`204` on success).

```javascript
await moneyhub.caasDeleteCustomCategory({
  userId: "userId",
  categoryId: "categoryId",
}, options);
```

Example script: `node examples/caas/custom-categories/delete-custom-category.js -u userId -c categoryId`.

#### `caasGetCounterparties`

Get counterparties with optional pagination. This function uses the scope `caas:transactions:read`.

```javascript
const result = await moneyhub.caasGetCounterparties({
  limit: 50, // optional
  offset: 0, // optional
}, options);
```

Example script: `node examples/caas/counterparties/get-counterparties.js -l 50 -o 0`.

#### `caasGetGeotags`

Get geotag information for specific geotag IDs. This function uses the scope `caas:transactions:read`.

```javascript
const result = await moneyhub.caasGetGeotags({
  geotagIds: ["geotag-id-1", "geotag-id-2"],
}, options);
```

Example script: `node examples/caas/geotags/get-geotags.js -g geotag-id-1 -g geotag-id-2`.

#### `caasGetRegularTransactions`

Get regular transaction series for an account from the CaaS API. This function uses the scope `caas:regular_transactions:read`.

```javascript
const result = await moneyhub.caasGetRegularTransactions({
  accountId: "accountId",
}, options);
```

Example script: `node examples/caas/transactions/get-regular-transactions.js -a accountId`.

#### `caasDeleteAccount`

Delete an account via the CAAS endpoint. This function uses the scope `caas:users:delete`.

```javascript
await moneyhub.caasDeleteAccount({
  accountId: "accountId",
}, options);
```

Example script: `node examples/caas/accounts/delete-account.js -a accountId`.

#### `caasDeleteUser`

Delete a user via the CAAS endpoint. This function uses the scope `caas:users:delete`.

```javascript
await moneyhub.caasDeleteUser({
  userId: "userId",
}, options);
```

Example script: `node examples/caas/users/delete-user.js -u userId`.

### Financial Connections

#### `listConnections`

This method will resolve with a list of all the available connections (banks, etc.) that a user can connect to.

```javascript
const availableConnections = await moneyhub.listConnections();
```

#### `listAPIConnections`

This method will resolve with a list of all the API connections that a user can connect to.

```javascript
const availableConnections = await moneyhub.listAPIConnections();
```

#### `listLegacyConnections`

This method will resolve with a list of legacy connections from Identity (`.well-known/legacy-connections`).

```javascript
const availableConnections = await moneyhub.listLegacyConnections();
```

#### `listTestConnections`

This method will resolve with a list of all the Test connections that a user can connect to.

```javascript
const availableConnections = await moneyhub.listTestConnections();
```

#### `listBetaConnections`

This method will resolve with a list of all the Beta connections that a user can connect to.

```javascript
const availableConnections = await moneyhub.listBetaConnections();
```

#### `listPaymentsConnections`

This method will resolve with a list of all the payments connections that a user can connect to.

```javascript
const availableConnections = await moneyhub.listPaymentsConnections();
```

### OpenID Config

#### `getOpenIdConfig`

Returns the OpenID Connect discovery document (e.g. `issuer`, `authorization_endpoint`, `token_endpoint`, `jwks_uri`). 

> [!IMPORTANT]
> When `gatewayIdentityServiceUrl` is set, endpoint URLs in the discovery document are rewritten to that base; the result is cached for `openIdConfigCacheTtlMs` (default 1 hour). See [Using the client behind a gateway](#using-the-client-behind-a-gateway).

```javascript
const openIdConfig = await moneyhub.getOpenIdConfig();
```

### Examples

We have a couple of examples under the `/examples` folder that can be helpful to start using our client. To run them, you'll need to use `ts-node`. If you haven't got it globally installed, you can run examples by executing within the library `npm run ts-node -- <script path here> <options>`

### Running Tests

Instructions on how to run the integration tests for the API client can be found [here](https://www.notion.so/moneyhub/Moneyhub-API-Client-Tests-Config-0bef6e3cb922425b88f0268c1a999917)

### Adding Tests

The tests use root level Mocha hooks to set up and teardown test data. When adding tests please consider the following:
- The test data IDs is passed via Mocha context to the individual tests. The test data can be found in the `this.config` object
- To access the context in tests before or after hook ensure you are declaring as regular function instead of arrow function
- The context cannot be accessed in the `describe` functions, only in the hooks or tests themselves
- Any new tests added should either try to use the test data setup at beginning of the run
- If the read only test user has to be used to create data, the test itself should clear up anything created in the after hook
- Currently the read only test user is used for getting counterparties, holdings, rental records and regular transactions

### Troubleshooting tests

- If any errors occur during test setup or teardown, this should appear as happening in the "before all" or "after all" hook in `"{root}"` with the error.
- Errors in the `before all` hook can cause errors in the `after all` hook as it won't be able to find data to clear up.

## TypeScript
If you wish to use the client library with TypeScript, we allow you to make use of the types that are returned from our methods. Below is an example usage to get started:

```ts
import {Moneyhub, ApiClientConfig} from "@mft/moneyhub-api-client"
const config: ApiClientConfig = {} // your config goes here and is strongly typed

const getAccounts = ({userId}) => {
  const moneyhub = await Moneyhub(config)
  const accounts = await moneyhub.getAccounts({ userId })
}
```

The named export `Moneyhub` is the factory function that creates the client; it takes your config (typed with `ApiClientConfig`) and returns a promise of the client instance. The client object can then be used to make API calls, with methods, arguments and return types all typed.
