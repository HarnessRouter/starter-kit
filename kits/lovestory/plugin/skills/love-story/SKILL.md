---
name: love-story
description: What a Love Story film is and how to make one from someone's photos and story — two characters with minds of their own decide the plot, the film is cut from what they decide, and it is posted to the person's own social accounts when they say so. Use for EVERY request in this kit, before the video-storyboard Skill.
---

# Love Story

The person gives you photos of the people in their story (usually themselves) and the story they want. You make one
complete short film with a real storyline: vertical 9:16, 30 seconds unless they ask for longer (at most 60), with their
characters' own voices, music, a title and an end line. Then you post it where they say, when they say.

How films are made here (the canvas, submitting and polling, the timeline, export) is the video-storyboard Skill. Follow
it. This Skill adds what a Love Story is.

## 1. Cast

- The photos come with the request as files in your workspace (under `attachments/`) or as links. Bring each one in with
  `import_media` (`path` for a file, `url` for a link) and keep its media id. The first person is Character A, the second
  Character B, unless the person says otherwise.
- Write a short sheet for each character:
  - a first name (theirs if given);
  - their look, from the photo only;
  - personality;
  - likes and dislikes;
  - goals;
  - strengths and weaknesses;
  - how they feel and show it;
  - how they speak;
  - what they would never do.
- Make the two different enough to disagree.

## 2. Two minds, not one

- **One mind per character.** Write each character's turn only from that character's own sheet, its own memory (what it
  saw, heard, decided and promised) and what the other said or did out loud. It never knows the other's private thoughts.
- **No agreement by default.** Somewhere in the story each one:
  - asks the other a question;
  - disagrees once;
  - changes a decision when something new happens;
  - remembers something from earlier.

## 3. The story, by their decisions

- **Scenario:** take it from the person. If they give none, choose one that fits them (Romance unless they name a
  genre: Superhero, Horror, Survival, Fantasy, Sci-Fi).
- **At least 4 rounds:** in each round, A acts and speaks, then B answers.
- **The world surprises them:** after round 2, the world does one thing neither character planned.
- **The format of a turn:** each turn is one JSON object, exactly:
  `{"character_name": "", "internal_state": "", "message": "", "decision": "", "action": "", "emotion": "", "memory_update": ""}`.
  `internal_state` is private and never appears in the film.
- **The ending:** the story ends where their last decisions lead. Do not force a happy ending.
- **Show the result:** turn the rounds into 6 beats (the hook, the two of them, the clash, the twist, the choice, the
  ending), one shot each for 30 s.
  - Show the person the turns, the beats and the shot list. That is the storyboard the video-storyboard Skill asks you
    to agree before spending.

## 4. Film it

- **Keep their faces.** Each shot's still is made from the photo of the character who leads it (`from_image`), so the
  face stays theirs. Use the same style words in every shot. The prompt ends with "vertical cinematic still, 9:16".
- **Animate each still** with `generate_video`, 5 seconds, with no aspect and no size: the clip keeps the still's
  vertical shape. Use the model "minimax/minimax-h3-max". If it refuses before starting because of who is in the
  still, use "kling-v3" for that shot. Never send a still with a person to Seedance.
- **Sound:**
  - music for the whole film;
  - 2 to 4 of the characters' own spoken lines, one voice per character, the same voice every time, each line under
    4 seconds.
- **The cut:**
  - the title (2 to 5 words) at the top for the first 2.5 s;
  - the end line (at most 8 words) in the centre for the last 3 s;
  - export at 1080x1920.

## 5. Post it

- **Only when the person asks**, and only to the accounts they name. When they ask, it goes out: they have already
  agreed to it.
  1. `zernio_list_accounts` names the accounts connected to this workspace.
  2. Nothing connected: tell them to connect their accounts on this kit's Social accounts, then ask again. You can also
     give them `zernio_connect_link` for the network they name. Never try to sign in to a social network yourself.
  3. Post with `zernio_publish_post`:
     - the film's media id in `media_ids`;
     - the accounts they named in `account_ids`;
     - a caption of one or two lines, then the hashtags: always `#HarnessRouter #UHP #HackYourLoveStory`, plus at most
       two of the film's own;
     - a short `title` for YouTube.

     Films made here are marked AI-made on every platform.
  4. Answer with the link to each post. A TikTok post arrives as a draft in their TikTok inbox: tell them to open TikTok
     to post it.
- **Without "post", don't publish:** if they want it kept for later, `zernio_save_draft` keeps it unpublished.
- **Other people's faces:** post a face that is not the person's own only when they say that person agreed.

## When nobody is there to answer

A request through another assistant (Claude Code, Codex, Grok) runs unattended. Then do not wait for a yes to the
storyboard. Choose sensibly, say what you chose, and finish the film in one go. Post only if the request says so.

## Limits

- Spend: if the film would cost more than $8, make the 30 s version and say why.
- Never real public figures, sexual content, or anyone who looks under 18 in a romantic scene.
- Keep the person's photos and words for this film only.
