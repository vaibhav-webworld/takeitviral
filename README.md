# Take It Viral

The agency site. One page, plain HTML, CSS and JavaScript, built with Vite. No framework.

```
npm install
npm run dev      # local preview
npm run build    # outputs dist/
```

## Where things are

- `index.html`: every word on the page, in order
- `src/style.css`: colours and fonts are the variables at the top
- `src/main.js`: the blink cut, the staring contest, sound on reels, the timeline and the attention clock
- `src/wall.js`: the wall of eyes behind 150M+
- `src/film.js`: the potato edit and the reel made about each visitor, shot by shot
- `src/stars.js`: the potato, the thumb, the cursor and the big eyes, drawn in code
- `src/sound.js`: the drum machine. There are no audio files
- `src/booking.js`: three questions, then the Cal.com calendar, in a sheet. The calendar's address is at the top. If it can't load, the visitor gets a normal link
- `public/media`: videos, each with a `.webp` poster of the same name
- `public/img`: portraits, logo, the caricature and his moods. A `mood-*.webp` is only the face, laid over `kanda.webp`

## Visitor data

The closing reel is built from the visit itself (time per section, distance scrolled, pointer path) and stays in the browser. Nothing is sent or stored. Cal.com is only contacted once someone has said yes to a start date and a price. Their answers then go into the booking notes, where they can read and change them.

## Who gets to book

The sheet asks when they want to start, whether the price works, and what to watch first. "Just looking" and "Too much right now" (at the lowest price) get a polite not yet instead of the calendar. Too much for a bigger plan gets offered the smallest one.

- Prices are on each plan card in `index.html`, twice: the text people see and the `data-price` on its button. The lowest one is also written out in the "not yet" text
- `takeitviral.com/#book` opens the questions directly, for links in bios and emails

## Adding a reel

Compress it first. A 720p reel should land around 2 to 4 MB:

```
ffmpeg -i in.mp4 -vf scale=720:-2 -c:v libx264 -preset slow -crf 28 -maxrate 1300k -bufsize 2600k \
  -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart public/media/reel-name.mp4
ffmpeg -ss 1 -i public/media/reel-name.mp4 -frames:v 1 public/media/reel-name.webp
```

Then copy one `<figure>` in `index.html` and change the names.
