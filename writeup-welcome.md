---
title: "Welcome to UITCTF"
ctf: "UITCTF"
date: 2026-06-22
category: misc
difficulty: easy
points: 10
flag_format: "UITCTF{...}"
author: "UITCTF Platform"
---

# Welcome to UITCTF

## Summary

A multi-part scavenger hunt spread across the landing page. Players must inspect the HTML source, open the browser console, check cookies, and examine HTTP response headers to recover the complete flag.

## Solution

### Step 1: Page Source

Right-click → View Page Source. In the HTML comments:

```
<!-- flag part 1: UITCTF{th1s_1s_ -->
```

### Step 2: Browser Console

Open DevTools (F12) → Console tab. A styled message prints:

```
part 2: just_th3_b3g1nn1ng
```

### Step 3: Cookies

Open DevTools → Application → Cookies → uitctf.vercel.app. The cookie `hint` contains:

```
part 3: _w3lc0m3_70_
```

### Step 4: Response Headers

Open DevTools → Network tab → reload the page → click the first request (`localhost` or `uitctf.vercel.app`) → Headers. Find:

```
X-Final: c7f}
```

### Step 5: Assemble

Concatenate the parts from steps 1–4 in order:

```
UITCTF{th1s_1s_  +  just_th3_b3g1nn1ng  +  _w3lc0m3_70_  +  c7f}
```

## Flag

```
UITCTF{th1s_1s_just_th3_b3g1nn1ng_w3lc0m3_70_c7f}
```
