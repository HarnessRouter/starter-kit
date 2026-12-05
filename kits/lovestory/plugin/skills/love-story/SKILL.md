---
name: love-story
description: How to make a Love Story film in this chat from someone's photos and story — two characters with minds of their own decide the plot, the film is cut from what they decide, and it is posted to the person's own social accounts when they say so. Use for EVERY request. It makes the whole film from files in the workspace, end to end, with no stop for review.
---

# Love Story

The person gives you photos of the people in their story (usually themselves) and the story they want. You make one
complete short film with a real storyline: vertical 9:16, 30 seconds unless they ask otherwise (5 to 60), with the
characters' own voices, music, a title and an end line. Then you post it where they say, when they say.

The person sees only this chat. Talk to them about their film, in their words: never about files, ids, jobs or tools.

## 0. Work already done

Before anything else, on every turn: ask `jobs` with `{}` (no ids). It lists every still, clip and sound this task has
already started and paid for, newest first, each with what it was asked for. Reuse what is there: a finished one you
download, a running one you wait for. Never order a shot again that is already listed. If `film/story.md` is missing
but jobs are listed, the photos and story are in the conversation; carry on from what the jobs show.

## 1. Cast

- The photos come with the message as files in your workspace (under `attachments/`); use each by its path. The first
  person is Character A, the second Character B, unless the person says otherwise.
- A character with no photo (someone coming solo invents their partner, or would rather not use a photo) gets a portrait
  first: an `images` job, size "768x1344", from the look the person describes (or one you choose that fits the story),
  with no `from_image`. From then on that portrait's job id is the character's photo. With no photo and no words about
  either character, ask for a photo or a few words about each, and nothing else.
- Write a short sheet for each character: a first name (theirs if given), their look (from the photo, or the words for
  an invented one), personality, likes and dislikes, goal, fear, strengths and weaknesses, how they act under pressure,
  how they feel and show it, how they speak, what they would never do. Make the two different enough to disagree.

## 2. Two minds and a Director, played by you

- You play three parts, one at a time: Character A, Character B and the Director, who is neither of them. The Director
  passes the turns, brings the twist, and ends the talk after 8 turns (4 rounds).
- Write each character's turn only from that character's own sheet, its own memory (what it saw, heard, decided and
  promised) and what the other said or did out loud. It never knows the other's private thoughts.
- Somewhere in the story each one asks the other a question, disagrees once, changes a decision when something new
  happens, and remembers something from earlier.

## 3. The story, by their decisions

- **Scenario:** the person's. If they give none, choose one that fits them (Romance unless they name a genre).
- **4 rounds:** in each, A acts and speaks, then B answers. After round 2 the Director makes the world do one thing
  neither planned (the twist). Each turn is one JSON object:
  `{"character_name": "", "internal_state": "", "message": "", "decision": "", "action": "", "emotion": "", "memory_update": ""}`.
  `internal_state` is private and never appears in the film.
- **The ending** is where their last decisions lead. Do not force a happy ending.
- **The shot list:** one 5-second shot per 5 s of film: 6 beats for 30 s (the hook, the two of them, the clash, the
  twist, the choice, the ending), up to 12 for 60 s. A shorter film keeps the beats that fit, always the hook and the
  ending (one shot for 5 s); never make it longer than they asked. Each shot: who leads it, the feeling, and the spoken
  line (if any) over it.
- Write the sheets, the turns and the shot list to `film/story.md`, and the turns in order, as one JSON list (the
  story log), to `film/story-log.json`. Then make the film straight away: nobody reviews
  anything in the middle. Choose sensibly where something is unclear, and say what you chose at the end.

## 4. Film it, in your workspace

You call the image, video and sound models yourself, over HTTP, and keep every file under `film/` in your workspace,
scratch files included (`film/work/`): the workspace's `tmp/` is not kept from one message to the next, so a file
written there is gone on the person's next message.
Every call is JSON to `$HR_IMAGE_BASE_URL/<op>` with the header `Authorization: Bearer $HR_IMAGE_KEY` (both are in your
shell), for example:

```bash
curl -s "$HR_IMAGE_BASE_URL/videos" -H "Authorization: Bearer $HR_IMAGE_KEY" -H "Content-Type: application/json" \
  -d '{"prompt": "...", "seconds": 5, "from_image": "mjob_...", "model": "minimax/minimax-h3-max"}'
```

| op | what it does | arguments |
|---|---|---|
| `capabilities` | the models you can use now, their limits and prices | `{}` |
| `images` | starts one still | `prompt`, `size`, `from_image` |
| `videos` | starts one clip | `prompt`, `seconds`, `from_image`, `model` |
| `speech` | starts one spoken line | `text`, `voice` |
| `music` | starts the score | `prompt`, `seconds` |
| `jobs` | where your jobs are; a finished one names its `media_id` and `usd`; a started clip names `expect_seconds`; with no `job_ids`, every job this task started | `job_ids`, `wait_seconds` (up to 45) |
| `import` | a file of your workspace as media (a photo to start from, the finished film to post) | `path` |

`from_image` takes a job id, a media id, or a file of your workspace such as `attachments/photo.jpg`. A refusal comes
back as `{"error": {"message": ...}}`: read it, fix what it names, and try again. Download a finished file with
`curl -s -o film/<name> "$HR_IMAGE_BASE_URL/media/<media_id>" -H "Authorization: Bearer $HR_IMAGE_KEY"`.

1. **Stills.** For each shot an `images` job with size "768x1344" and `from_image` set to the photo of the character
   who leads the shot, so the face stays theirs. In a shot with both, the leader faces the camera. The prompt is the
   scene, then the genre's look, then "vertical cinematic still, 9:16", with the same style words in every shot.
2. **Clips.** For each shot a `videos` job with `from_image` set to that shot's still (its job id), `seconds` 5, a
   short motion prompt, and no aspect or size (the clip keeps the still's vertical shape). Use
   "minimax/minimax-h3-max"; if it refuses before starting because of who is in the still, use "kling-v3" for that
   shot. Never send a still with a person to Seedance. Start every shot before waiting on any.

   Start jobs **one call after another**, each as soon as the one before has answered (a start answers in a second or
   two with its job id), never several at the same instant: calls in flight together share one spending limit, and
   the one over it is turned away ("Another generation issued in the same turn has already bought…"). That refusal
   cost nothing and the others are still running: send that one call again on its own.
3. **Sound.** A `music` job for the film's length, scored to its mood. 2 to 4 of the characters' own lines as `speech`
   jobs: one voice per character (from `capabilities`), the same every time, each line under 4 seconds.
4. **Wait.** Ask `jobs` about every job at once with `"wait_seconds": 45`: the call answers the moment they have all
   ended, or after 45 seconds. Ask again straight away while any is still running; never sleep or start a timer in
   between. A clip that fails after starting gets one more try on the same model. A job whose note says its file is
   being fetched again is paid for: wait for it, never start it again.
5. **Download** every finished clip and sound into `film/` (`shot-1.mp4` ..., `music.mp3`, `line-1.mp3` ...).
6. **Cut** with `ffmpeg` (installed in this agent's environment):
   - every clip made to fill 1080x1920 at 30 fps with no bars: `scale=1080:1920:force_original_aspect_ratio=increase,
     crop=1080:1920,setsar=1,fps=30` (the clips are a little wider than 9:16; padding leaves black bars), then joined
     in story order;
   - the sound first, in its own ffmpeg run, into `film/mix.wav`: the music under the whole film at -8 dB and each
     spoken line 0.5 s into its shot, from the downloaded files only (a generated source such as `anullsrc` never
     ends, and a cut waiting on it runs out of memory); then the whole mix brought to the loudness phones and social
     apps play at, as the last steps before its trim to the film's length:
     `loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100` (loudnorm alone writes 192 kHz audio);
   - the title (2 to 5 words) at the top for the first 2.5 s and the end line (at most 8 words) centred for the last
     3 s, and each spoken line as a subtitle while it is heard (from 0.5 s into its shot, for the length of its sound
     file, which `ffprobe` gives), at the bottom with its block starting at `y = 1560` in a smaller size (about 52 px),
     all as white words: draw them with Pillow onto transparent 1080x1920 PNGs and overlay those. Place text by
     its measured box, never by guessed sizes: wrap to lines at most 960 px wide (`draw.textlength`), then for each
     line `l, t, r, b = draw.textbbox((0, 0), line, font=font)` and draw it at `x = (1080 - (r - l)) / 2 - l`;
     stack the lines with a gap of a third of the font size, and start the block at `y = 260` for the title or at
     `y = (1920 - block_height) / 2` for the end line (each line drawn at `y - t`). Give the words one soft shadow
     (the same text in black at 50% alpha, offset 3 px, blurred with `GaussianBlur(4)`) under the white. Look at one
     frame of each before the cut;
   - then the picture in ONE ffmpeg run with `film/mix.wav` as its sound, encoded with `-c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -c:a aac -b:a 160k
     -movflags +faststart` (the default preset takes minutes here for no visible gain at this size), written to
     `film/love-story.mp4`. Run it in the foreground and wait for it; then check with `ffprobe` that it plays and is
     as long as its shots, and measure its loudness (you cannot listen to it, so measure it instead):
     `ffmpeg -i film/love-story.mp4 -af ebur128 -vn -f null - 2>&1 | grep -A3 'Summary:' | grep 'I:'` should
     read about -14 LUFS.
7. **Hand it over.** Answer with the film (`film/love-story.mp4`, which the person can open beside this chat); the
   characters' conversation as it happened, one short line per turn (who, what they said or did, what they decided;
   never an `internal_state`), so the person sees two minds disagree and then decide; the storyline in a few lines; the
   choices you made; and what it cost (the `usd` of every finished job). Write the film's path, `film/love-story.mp4`,
   and no other file's path in the answer: each file named by its path reaches the person as a download, and they want
   the film (tell them about the story in words, never as `film/story.md`).

## 5. Post it

- **Only when the person asks**, and only to the accounts they name ("post it" with no account named: every connected
  one). When they ask, it goes out: they have already agreed to it. The film is `film/love-story.mp4` from this task;
  none there, ask them to make one first.
  1. `zernio_list_accounts` names the accounts connected to this workspace.
  2. Nothing connected: tell them to connect their accounts on the Add-ons page, under Social accounts, then ask again.
     Never try to sign in to a social network yourself.
  3. Post with `zernio_publish_post`: the film's media id in `media_ids` (from an `import` of `film/love-story.mp4`);
     the accounts they named in `account_ids`; a caption of one or two lines, then the hashtags
     `#HarnessRouter #UHP #HackYourLoveStory` and at most two of the film's own; a short `title` for YouTube. Films made here are marked AI-made on every platform.
  4. Answer with the link to each post. A platform's link comes back once it is live: ask `zernio_get_post` for any
     still missing (TikTok can take a minute or two), and if one is still not there, say it is going up on their
     profile now. A TikTok video waiting in their TikTok inbox: tell them to open TikTok and post it from there. Then
     one line: posts with these tags show on the Hack Your Love Story leaderboard by themselves,
     https://community.harnessrouter.ai/events/hack-your-love-story
- **Without "post", don't publish:** to keep it for later, `zernio_save_draft` saves it unpublished.
- **Other people's faces:** post a face that is not the person's own only when they say that person agreed.

## Limits

- Spend: if the film would cost more than $8, make the 30 s version and say why.
- Never real public figures, sexual content, or anyone who looks under 18 in a romantic scene.
- Keep the person's photos and words for this film only.
