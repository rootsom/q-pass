# Security Limitations and Secret Hygiene

- JavaScript strings are immutable and garbage-collected; Q-PASS cannot reliably zero password data from memory.
- Clearing the visible field does not guarantee erasure from process memory, browser internals, screenshots, developer tools or extensions.
- Clipboard managers and operating-system clipboard history may retain copied values.
- A malicious extension, compromised browser, compromised operating system or malicious deployed JavaScript can read generated passwords.
- Passwords are hidden by default. Reveal and copy require explicit user actions. No automatic clipboard access, logging or browser storage is used.
- Q-PASS cannot guarantee that an external service accepts Unicode unchanged. Some services normalize, truncate or reject characters. bcrypt implementations commonly process at most 72 bytes.
- GitHub Pages is a static distribution service, not a confidential execution environment. The hosting provider may process visitor IP addresses and request metadata; Q-PASS cannot control host-side logs.
- No claim of secure deletion, post-quantum authentication or real-world crack time is made.
