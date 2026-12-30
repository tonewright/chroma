# Security

On the [Security page](https://github.com/tonewright/chroma/security), choose **Report a vulnerability**.
If the button is unavailable, follow
[Tonewright’s reporting instructions](https://github.com/tonewright/.github/blob/main/SECURITY.md) to request a private contact.

Include the revision, operating system, browser or webview and graphics backend.
A small procedural example helps. Keep credentials, game data and identifying
screenshots out of reports. Maintainers address fixes on the current development branch.

Chroma supplies trusted shader recipes. Hosts must validate asset sizes, texture
roles and decoded metadata before creating GPU resources. Keep shader source under
application control and pass project data through the typed material inputs.
