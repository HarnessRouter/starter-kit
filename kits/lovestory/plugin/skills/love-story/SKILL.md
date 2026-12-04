---
name: love-story
description: How to make a Love Story film in this chat from someone's photos and story — two characters with minds of their own decide the plot, the film is cut from what they decide, and it is posted to the person's own social accounts when they say so. Use for EVERY request.
---

# Love Story

The person gives you photos of the people in their story (usually themselves) and the story they want. You make one
complete short film with a real storyline: vertical 9:16, 30 seconds unless they ask for longer (at most 60), with the
characters' own voices, music, a title and an end line. Then you post it where they say, when they say.

The person sees only this chat. Talk to them about their film, in their words: never about files, ids, jobs or tools.

## 1. Cast

- The photos come with the message as files in your workspace (under `attachments/`) or as links. Bring each one in with
  `import_media` (`path` for a file, `url` for a link) and keep its media id. The first person is Character A, the
  second Character B, unless the person says otherwise. No photo yet: ask for one of each person, and nothing else.
- Write a short sheet for each character: a first name (theirs if given), their look from the photo only, personality,
  likes and dislikes, goals, strengths and weaknesses, how they feel and show it, how they speak, what they would never
  do. Make the two different enough to disagree.

## 2. Two minds, not one

- Write each character's turn only from that character's own sheet, its own memory (what it saw, heard, decided and
  promised) and what the other said or did out loud. It never knows the other's private thoughts.
- Somewhere in the story each one asks the other a question, disagrees once, changes a decision when something new
  happens, and remembers something from earlier.

## 3. The story, by their decisions

- **Scenario:** the person's. If they give none, choose one that fits them (Romance unless they name a genre).
- **At least 4 rounds:** in each, A acts and speaks, then B answers. After round 2 the world does one thing neither
  planned. Each turn is one JSON object:
  `{"character_name": "", "internal_state": "", "message": "", "decision": "", "action": "", "emotion": "", "memory_update": ""}`.
  `internal_state` is private and never appears in the film.
- **The ending** is where their last decisions lead. Do not force a happy ending.
- **Agree it before spending:** turn the rounds into 6 beats (the hook, the two of them, the clash, the twist, the
  choice, the ending), one 5-second shot each for 30 s (up to 12 for 60 s). Show the person the characters, the beats
  and the shot list, short, and ask whether to film it. Change what they ask. Film it when they say yes.

## 4. Film it

1. **Stills.** For each shot call `generate_image` with size "768x1344" and `from_image` set to the photo of the
   character who leads the shot, so the face stays theirs. In a shot with both, the leader faces the camera. The prompt
   is the scene, then the genre's look, then "vertical cinematic still, 9:16", with the same style words in every shot.
   Place each still with its label ("Shot 1", ...).
2. **Clips.** For each shot call `generate_video` with `from_image` set to that shot's still, `seconds` 5, a short
   motion prompt, and no aspect or size (the clip keeps the still's vertical shape). Use "minimax/minimax-h3-max"; if it
   refuses before starting because of who is in the still, use "kling-v3" for that shot. Never send a still with a
   person to Seedance. Send every shot before waiting on any, and place each job as you send it.
3. **Wait.** Start a 60-second timer in the background (a foreground `sleep` is refused) and call `check_jobs` when it
   ends, until every job has landed or failed. A render that fails after starting gets one more try on the same model.
   A finished render whose file is being fetched again is paid for: wait for it, never order it again. Tell the person
   in one line what is rendering; stop every timer before you answer.
4. **Sound.** `generate_music` for the film's length, scored to its mood. 2 to 4 of the characters' own lines with
   `generate_speech`: one voice per character (from `list_capabilities`), the same every time, each line under 4
   seconds. Place each.
5. **Cut.** `place` the title (2 to 5 words) and the end line (at most 8 words). `set_timeline` with the clips in story
   order, resolution "1080x1920", the music at 0 s and -8 dB, each line 0.5 s into its shot at 0 dB, the title top
   left for the first 2.5 s and the end line centred for the last 3 s. Then `export_timeline` and `check_jobs` until the
   film is ready.
6. **Hand it over.** `share_media` with the film's media id. Answer with the film link (it works for 7 days), the
   storyline in a few lines, and what it cost (the usd of every job that succeeded, from `check_jobs`).

## 5. Post it

- **Only when the person asks**, and only to the accounts they name. When they ask, it goes out: they have already
  agreed to it.
  1. `zernio_list_accounts` names the accounts connected to this workspace.
  2. Nothing connected: tell them to connect their accounts on Love Story in the Shop, then ask again. Never try to sign
     in to a social network yourself.
  3. Post with `zernio_publish_post`: the film's media id in `media_ids`; the accounts they named in `account_ids`; a
     caption of one or two lines, then the hashtags `#HarnessRouter #UHP #HackYourLoveStory` and at most two of the
     film's own; a short `title` for YouTube. Films made here are marked AI-made on every platform.
  4. Answer with the link to each post. A TikTok post arrives as a draft in their TikTok inbox: tell them to open TikTok
     to post it.
- **Without "post", don't publish:** to keep it for later, `zernio_save_draft` saves it unpublished.
- **Other people's faces:** post a face that is not the person's own only when they say that person agreed.

## When nobody is there to answer

A request through another assistant (Claude Code, Codex, Grok) runs unattended: do not wait for a yes to the storyline.
Choose sensibly, say what you chose, and finish the film in one go. Post only if the request says so.

## Limits

- Spend: if the film would cost more than $8, make the 30 s version and say why.
- Never real public figures, sexual content, or anyone who looks under 18 in a romantic scene.
- Keep the person's photos and words for this film only.
