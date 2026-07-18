---
title: "Welcome Flag"
ctf: "UITCTF"
date: 2026-07-17
category: misc
difficulty: easy
points: 10
flag_format: "UITCTF{...}"
author: "UIT CTF Team"
---

# Welcome Flag

## Summary

A 4-part welcome flag hidden across HTML source, browser console, cookies, and HTTP response headers on the UITCTF platform homepage.

## Solution

### Step 1: HTML Comment

View the page source of `https://uitctf45678.netlify.app`. An HTML comment reveals part 1:

```html
<!-- flag part 1: UITCTF{th1s_1s_ -->
```

### Step 2: Browser Console

Open DevTools console — a styled `console.log` from the client-side JS bundle (`83057`) prints:

```
Welcome to UITCTF!
part 2: just_th3_b3g1nn1ng
```

### Step 3: Cookies

Inspect the `Set-Cookie` response header from the homepage. A cookie named `hint` contains part 3:

```
Set-Cookie: hint=part%203%3A%20_w3lc0m3_70_
```

URL-decoded: `_w3lc0m3_70_`

### Step 4: Response Headers

The same homepage response includes a custom header `X-Final` with part 4:

```
X-Final: c7f}
```

## Flag

```
UITCTF{th1s_1s_just_th3_b3g1nn1ng_w3lc0m3_70_c7f}
```
