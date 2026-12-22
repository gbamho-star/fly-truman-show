# The Truman Fly Show

A real fruit fly brain living in a fake town, where everyone is an actor except him.

**[Download for Windows](https://github.com/gbamho-star/fly-truman-show/releases/latest/download/TrumanFlyShow.exe)** (121 MB, free)

![Truman, a man with a fly's head, stops in the street and thinks "What was that?" A panel shows his brain.](images/town.jpg)

Truman's brain is a working model of a real fly's brain, with all 138,639 mapped neurons running live on your computer.
He lives under a dome with a painted sky. He has a job, a best friend and a sweetheart, and he has no idea it is all a show. You are the director.

## Play it
1. Download [TrumanFlyShow.exe](https://github.com/gbamho-star/fly-truman-show/releases/latest/download/TrumanFlyShow.exe) (Windows 10 or 11, 64-bit).
2. Double-click it and wait. The first start can take a minute while it unpacks the brain. Your browser then opens the show.
3. Close the black window to stop.

Windows may say "unknown publisher", because the program is not signed with a paid certificate.
Nothing is sent anywhere: it only runs at http://localhost:8791 on your own computer.

## Things to do
- **Plant a thought** such as "maybe I should escape", and he will think it was his own idea.
- **Read his mind:** his thought bubble changes with the neurons that are firing.
- **Cause trouble:** drop a stage light, make it rain only on him, or loop the actors.
- **Send in a friend:** Buzz, Ruby, Mr. Mosca or Nettie.
- **Watch him** through hidden cameras, a friend's button-cam or his own eyes.
- **Light the exit** and see if he finds the edge of the world.

**Controls:** drag to look around, scroll to zoom, and click the ground to drop sugar.

## Planting thoughts
Type anything into "Plant a thought", such as "hey, maybe I should escape". It appears in his bubble as his own idea.
The game looks for words it knows (escape, sugar, a friend's name, home, café, park, sleep, fly, dance, left, right, stop, walk) and secretly
fires the neurons that would react to something being there. His brain then does the steering. It picks the route; his neurons follow it.
Other words still show up as a passing thought, but do nothing.

## What is real
- All 138,639 neurons and 15 million connections of the FlyWire map (v783) run live, with the equations from Shiu et al. (Nature, 2024).
- Turning, walking, escaping and eating are read from real, named neurons: DNa01/02/06, DNp09/DNg97/DNg100, the giant fibre (DNp01), and MN9.
- Things he sees, tastes, hears and touches fire his real sensory neurons.

## What is made up
- A steady "go for a walk" signal by day (the model is silent without input). It switches off at night and while he tastes sugar.
- His eyes: the game tells his motion-spotting neurons where things are. He does not see actual pictures.
- His job, pay and head movements. On shift, the game picks the delivery route and his neurons steer him along it.
- Hunger, getting bored of things, sleep times, sliding along walls, and a slow trim that stops him walking in circles.
- The strength of each neuron-to-movement link, which is hand-tuned.
- Smell is off: 429 relay neurons (type ALLN) are silenced, because they push the model into an endless storm.
- His thought bubbles. A fly brain has no words, so the game translates whichever neurons are firing. The small print names them.
- He does not learn or remember. His friends are scripted.

## Design choice
The brain runs in a local Python program and the city in the browser. Running it all in the browser would be easier to share but slower. A full physics body would be more realistic but too heavy for a laptop.

## Run or build it from the code
```
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt pyinstaller
```
Put these files in a folder called `brain-data`: `Connectivity_783.parquet` and `Completeness_783.csv` from
[philshiu/Drosophila_brain_model](https://github.com/philshiu/Drosophila_brain_model), and `Supplemental_file1_neuron_annotations.tsv` from
[flyconnectome/flywire_annotations](https://github.com/flyconnectome/flywire_annotations), renamed to `neuron_annotations.tsv`.
Then run `python server/prepare.py` once and `start-show.bat` to play, or `build-exe.bat` to make the .exe. Made with Python 3.13.

## Credits
See [CREDITS.md](CREDITS.md). The fly brain data is CC BY-NC 4.0: share it with credit, but not commercially.
