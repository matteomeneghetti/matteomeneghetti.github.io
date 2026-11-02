---
title: 'Hello, world (from a microcontroller)'
description: 'Why this site exists and what to expect from these notes.'
pubDate: 2026-11-02
tags: ['meta']
draft: true
---

> **Draft placeholder.** Replace this with your first real note, then remove `draft: true`.

This is where longer write-ups will live: embedded systems, real-time firmware on Zephyr,
industrial protocols, control and the occasional robotics side-quest.

## Code blocks work

```c
#include <zephyr/kernel.h>

int main(void)
{
    while (1) {
        printk("hello from the bench\n");
        k_msleep(1000);
    }
    return 0;
}
```

## Writing a new note

1. Add a Markdown or MDX file under `src/content/notes/`.
2. Fill in `title`, `description`, `pubDate` and `tags`.
3. Keep `draft: true` until it's ready. Drafts show in `npm run dev` but never get published.
