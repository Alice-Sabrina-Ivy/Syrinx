// phrases.js — everyday sentences to read out loud, 10 to 14 syllables each, written for this page (none is from a book, a song, a film or a list for speech tests).
// One line is one sentence, so a diff shows which came and which went. Part of the Training tab, not of the page's first load.
//
//   words | what it is about | what it is good for | how much voice two machine voices need for it, tenths of a second (measurements/training-whole-sentence-2026-12-28.md)
// about: one or two letters, a letter a thing (a rain, b bus and train, c cat …): no two with the same letter in one reading.
// good for, counted from a pronunciation dictionary: e ee  a ay  o oh  h ah: enough of that sound, little of the other side  r, w enough of what is hard there (home, more /
// easy, three)  b both sides  s a sentence by itself up to the comma
const SAY = `
Five more minutes, and then I’ll really get up.|zH|s|22
The cat took my whole side of the bed again.|zc||23
Leave the curtains shut, it’s way too early.|wH|wbs|22
Where did my other slipper go this time?|A||21
This floor is so cold, I’m walking on my toes.|uI|ors|26
Give it a minute, the hot water takes a while.|VO|bs|22
There’s one more squeeze in this tube, I can feel it.||bs|25
Is this towel clean, or did somebody use it?|lQ|bs|24
I turned off the alarm and went right back to sleep.|z|b|27
That’s my favorite mug, the one with the chip.|r|s|22
I made tea an hour ago and forgot to drink it.|rR|b|24
Smell this milk for me, is it still okay?|hY|s|23
This jar won’t open, do you want to try it?|jP|ohs|24
Are the eggs supposed to float to the top like that?|e|o|25
I dropped an egg on the floor and stepped right in it.|eu||25
Every spoon I own is in the sink right now.|P|o|22
Save me the end of the bread, I like that piece.|j|ws|25
These bananas went from green to brown overnight.|MJ|b|25
Somebody ate the last piece, and it wasn’t me.|iS|ewbs|25
How does honey get on the outside of the jar?|jP||23
Take the big coat, it gets cold when the sun goes down.|Aa|orbs|30
Leave the umbrella here, it’s not going to rain.|a|wbs|26
There’s a rock in my shoe, hold this for a second.|A|os|25
Your shoe’s untied again, careful on the stairs.|uA|s|26
Did I turn the stove off, or do I just think I did?|s|s|28
Whose hat is this and how long has it been here?|A|ob|23
I’ve got nine socks here, and not one of them matches.|l|hbs|28
That laundry’s been in the machine since Monday.|lF|b|23
Everything came out pink because of one red shirt.|l||26
I’m not going to iron it, nobody will notice.|l|ors|25
A button came off, and it rolled under the stove.|As|orbs|24
Somebody left a tissue in the pocket again.|A||24
You fold the towels, and I’ll do all the small stuff.|l|ors|27
It’s been raining since three, and the street’s a lake.|aI|eaws|25
Is there a window open, or is it just me?|w|s|23
It’s too hot to cook, let’s just eat something cold.|OS|orbs|27
Come sit over here, there’s a bit of sun left.|a|s|24
It said sun all day, and now look at it pour.|a|orbs|24
Was that thunder, or somebody’s garage door?|av|s|24
Somebody’s frying onions, and now I’m hungry.|XS|s|26
There’s a package for you, I put it in the hall.|xu|s|23
Could I borrow your ladder, just until tonight?|UF|s|24
She left a bag of tomatoes outside my door.|Xv|b|26
I got your mail by mistake, it’s mostly flyers.|U|wbs|27
Is there any cream cheese left, or did we eat it?|hS|ews|26
The cake needs eight more minutes, don’t even peek.|iH|eawbs|24
It says to bake it for an hour, but I’m hungry now.|sS|bs|26
I followed the recipe, and it still came out weird.|s|bs|26
Don’t throw out the pasta water, we need some of it.|sV|ohrbs|26
Do you want the last slice, or can I have it?|Nj|s|24
It needs salt, and maybe a squeeze of lemon.|so|ewbs|23
None of these lids go with any of these pots.|Ps|wb|22
How do you want your eggs, or do you not want eggs?|e|hs|28
Let the pan soak overnight, it’ll come off by itself.|Ps|rs|29
The dishwasher’s beeping, can you make it stop?|Pb|bs|23
This sponge has to go, it smells like a pond.|PY|s|25
Careful with that glass, it’s got a crack in it.|P|s|24
The remote’s under you, I can see the corner.|BI|bs|22
Move over, you’re sitting on my half of the couch.|Cx|o|25
I’ve seen this one three times, and I always fall asleep.|mz|wbs|31
Every time I sit down, I need something from upstairs.|Cu||32
This table wobbles, put some paper under that leg.|CE|bs|27
I had my glasses on my head the whole time.|||24
My phone’s ringing somewhere, and I can’t tell where.|p|s|27
I put it in a safe place, and now it’s gone.|I|bs|25
What did I come in here for, was it the scissors?|IU|s|25
The door handle came off in my hand this morning.|vz|orb|24
This drawer only opens if you lift it a bit.|C|or|23
It drips all night, so I put a cloth under it.|z|ors|26
Hold the flashlight still, I can’t see the screw.|B|bs|27
It worked just fine until I tried to fix it.|B||23
There’s one screw left over, and that can’t be good.|B|rs|25
The doorbell’s broken, you have to knock or call.|vp|ors|25
Tap it on the side, sometimes it comes back on.|O|s|27
Is the heat even on, or is it broken again?|BO|bs|24
Take that end, and tell me when you’ve got it.|x|s|21
It won’t fit through the door, turn it on its side.|Cv|ors|24
How did we ever get this thing up the stairs?|Cu||23
Set it down for a second, my fingers are slipping.|x|s|27
Did the cat eat already, or is he faking it?|cS|ws|24
There’s a bee in the kitchen, leave the window open.|gw|bs|24
There’s a spider in the bathtub, and I’m letting it stay.|c|s|27
The dog got as far as the door and saw the rain.|da|ohrb|26
That cat isn’t ours, it only comes here to eat.|cS|wbs|25
The ants are back, they’re coming in by the sink.|gP|s|22
The basil gave up, but the mint’s taking over.|y|bs|23
How much water does a cactus even need?|yV|b|22
I’ve kept this plant alive for nine years, don’t ask me how.|y|b|33
It needs a bigger pot, the roots are coming out.|ys|ohbs|23
I’m so tired, I put the milk in with the plates.|zP|s|26
I closed my eyes for a second, and now it’s ten.||s|27
Let’s stay in tonight, it’s been a really long day.|F|eawbs|25
My feet are freezing, could you pass me that blanket?|zO|ws|27
There’s a mosquito in here, I can’t sleep like this.|gz|ews|27
I finally cleaned out that drawer, you can see the bottom.|CQ|bs|29
I fixed it myself, with tape and a paper clip.|BE|s|26
It took me all evening, but I got the stain out.|l|wbs|25
The whole place smells like oranges, I like it.|MY|bs|24
I found ten dollars in the pocket of my coat.|AR|oh|24
We’re having breakfast for dinner, who wants eggs?|es|s|24
I vacuumed an hour ago, and look at it now.|uH|ohs|23
Do we keep this, or can it finally go?||bs|22
The bag split on the stairs, there’s rice everywhere.|su|s|26
They said between eight and four, so I’m still waiting.|q|eawbs|27
They’ll be here at eight, and there’s nothing to eat.|S|ews|21
Take some of this cake home, I can’t eat it alone.|iS|wbs|26
It takes me three alarms to wake up on a weekday.|z|eawb|26
The heater makes this weird clicking noise at night.|Bz|ew|24
The peas are way in the back behind the ice cream.|Oh|ew|26
Please save me a piece of that before they eat it all.|iS|ewb|26
Can we make pancakes again this weekend?|eF|ew|22
We need to eat the peaches before they go bad.|MS|ewb|23
I sweep in here every day and it’s never clean.|Q|ew|24
I taped the note to the screen so I’d see it.|E|ewb|22
That chair squeaks every single time you lean back.|C|w|26
I labeled every box and still can’t find the tape.|xR|wb|26
These jeans take three days to dry in this weather.|la|eaw|26
Maybe the rain will ease up by eight or so.|a|eawb|22
It rained straight into my face the whole way here.|aI|eawb|25
The neighbor’s cat sleeps on the seat of my bike.|Ib|ew|23
The mail came late again, and it’s not even mine.|UH|eawbs|26
The people across the street keep bees on their roof.|gu|wb|25
Could you feed the cat while I’m away this week?|cF|ew|22
Their dog acts like I’ve been away for years.|d|b|23
The cat’s been asleep on me since three, I can’t get up.|cz||29
That bird wakes me up at the same time every day.|f|eaw|25
We could play a game or just sit here and complain.|L|eaw|27
My plant’s got three new leaves, come and have a look.|yT|bs|27
My cake came out of the pan in one piece.|is|eawb|22
This is the first peach that tastes like a peach.|MY|ew|25
The screen went gray and then it made a strange beep.|J|eaw|25
Can you reach the cake pan up there for me?|si|w|21
Do we need to take the legs off the table?|C|eawb|21
Are these plates clean or did they only get rinsed?|PQ|ewb|25
Did the mail come yet or is it late today?|UF|eaw|21
Is it okay to leave the heat on all day?|O|eawb|20
Nobody told me the coffee was this strong.|r|or|24
All of my socks have a hole in the same spot.|lT|ohb|24
I’m not going out in the snow in these shoes.|aA|ohrb|23
That coffee pot’s been on since four this morning.|rz|oh|25
The popcorn was gone before the movie even started.|m|ohrb|27
This pot’s too small for all of that pasta.|s|ohr|24
I forgot the sauce on the stove and now it’s glue.|sR|ohr|25
The moon was so bright I had to close the curtains.|aw|r|25
That window over the sofa won’t close all the way.|wI|orb|26
My washer walks across the floor when it spins.|lu|or|27
The dog rolled over the second you walked in.|dI|or|22
That clock’s been stopped at four since I moved in.|H|oh|26
This couch is so soft I can’t get back up.|C||24
This hall’s so narrow we had to take the door off.|Cv|orb|24
It snowed on the laundry I forgot outside.|lR|o|23
A whole drawer full of cords and none of them fit.|pC|or|25
Don’t throw the box out until we know it works.|xB|ohr|25
My smoke alarm goes off whenever I make toast.|jz|orb|27
There was a frog in the watering can this morning.|dz||23
There’s been an owl out there since about four.|f|oh|21
The dog got hold of the loaf on the counter.|jd|ohr|22
Do we even own a broom, or should I borrow one?|Q|obs|26
Who wants the last bowl before I wash the pot?|sl|ohr|24
Can I throw this out, or do you want to fix it?|CB|ohs|25
Can you call my phone so I know where it is?|p|or|24
I’ve been meaning to hang that picture since April.|J||24
I can never remember what this switch is for.|BR||23
There’s always one chair that’s only for clothes.|C|or|24
The instructions are all pictures, not a single word.|CJ|s|28
Next time we’re paying somebody to do this.|xD||23
I’d forgotten how much I like this blanket.|z||22
I stepped on something wet and I don’t want to know.|ua|o|25
There’s nothing in the fridge but mustard again.|O||22
Eight hundred pieces and they’re all the same gray.|LJ|eawb|24
I went out for bread and came home with a plant.|Dy|b|25
I made way too much so please take a plate home.|sP|earwb|27
There’s a clean towel on the chair by your bed.|Xz||22
Can you aim the fan at me for a second please?||w|25
My note says to call someone back but not who.|Ep|or|26
My bike’s in the hallway, so just climb over it.|Iu|rs|26
That song’s been stuck in my head since this morning.|nz||26
It said pale gray on the can and it came out pink.|J|eawb|26
Wait, you’re leaning on the part I just painted.|Jq|eawb|24
You can hear the train from here late at night.|bz|eaw|22
It turns out three families feed the same cat.|c|ewb|25
You wouldn’t believe how much these fish can eat.|fS|ewb|22
Ten weeks of watering for one strawberry.|y|b|22
I sat down to take off my shoes and fell asleep.|Az|b|27
Nobody’s eating those beets, so I’ll freeze them.|oO|rwbs|25
My cookies always turn into one big cookie.|i||25
You’re not supposed to eat that part of the cheese.|hS|b|24
I can reach it, just keep the chair steady for me.|BC|ews|25
This tape sticks to everything except the paper.|xE|w|24
Let’s play again, I wasn’t paying attention.|LD|bs|24
It was supposed to be a scarf and now it’s a sock.|lA|oh|25
Does this candle smell like peach or like soap?|MY||25
Let’s leave the dishes and just sit here a while.|P||25
I clean these windows and it rains, every time.|wQ|ews|26
We could eat outside if it stays this sunny.|aS|ew|22
There’s a whole tree growing in the rain gutter.|ay|b|21
I eat it right out of the pan, it saves a plate.|sP|eawbs|25
Hold on, my sock’s caught on a nail in the floor.|ul|ohb|26
I ironed it for an hour and forgot the collar.|RH||23
There’s soup on the stove if you haven’t eaten.|sS|b|21
How did I burn the bottom and leave the top frozen?|NO|ohb|25
Somebody ate all the frosting and left the cake.|iS|wb|24
What do you call that thing you mash potatoes with?|op||25
I dropped the phone in the soup and it still works.|pB|o|24
My coat’s got more dog hair on it than the dog.|dA|or|25
It took four of us to get the old stove out.|s|or|23
I hung the photo too low and now I’m used to it.|J|or|25
The box we need is the one at the bottom, of course.|x|b|26
I lost the bolt that holds the whole thing together.|BI|or|25
Something in the wall knocks when the water’s on.|Vv|oh|23
There was a pen in the wash with all my good shirts.|El||25
Is it normal for the stove to make that sound?|s|ob|23
Do you know anyone who wants an old sofa?|C|or|23
Now what’s the dog got in his mouth this time?|d|oh|25
Would it be awful if we skipped the laundry?|l||21
My battery’s almost gone, and the cord’s too short.|p|ors|28
I know every board in this floor that squeaks.|u|orb|24
A fox walked right across the lawn this morning.|dz|or|25
The knob came off, so now we use a spoon.|P|ohrbs|24
Now I remember why I never make bread.|ij||21
It’s not a mess, I know where everything is.|E|s|23
Nothing happens when I press it, so I press harder.|A|s|27
Something in the fridge has started to grow.|O||20
This is the last time I buy a plant on sale.|yD||25
That’s enough for today, the rest can wait.|qS|s|21
If I sit down now I won’t get up again.|z|oh|23
I can smell your toast from all the way down here.|jI|b|26
Come on, it worked perfectly fine yesterday.|B||25
Move your tail, I need to get to the keyboard.|cx|ewbs|23
Is the dough supposed to come up over the bowl?|jP|or|22
Sit anywhere you like, just not on that chair.|XC|s|25
You don’t have to help, just keep me company.|X|bs|24
Do you eat mushrooms or should I leave them out?|oS|b|23
Thanks for doing the floors, it looks like new in here.|uT|orbs|27
No thanks, I already had two bowls of it.|PT|or|25
Whatever you put in there, do it again next time.|s||27
My guess is the batteries are in backwards.|p||22
I had no idea this thing came with a light.|B|b|22
So this is where my scissors went last winter.|U||24
I bought the same gray sweater again by mistake.|lJ|eawb|24
I like it when the street goes quiet like this.|I||24
One more episode and then I’m really off to bed.|mz|b|25
Don’t tell me how it ends, I’m only halfway through.|K|orbs|28
Split the last bagel with me, I’m not that hungry.|eS|bs|27
That smells amazing, what did you put in it?|sY|s|22
I keep buying kale and then I never eat it.|oS|ew|22
Half an hour ago this was a whole watermelon.|MH|or|23
I kept the box for years and threw away the thing.|x|b|26
I can’t believe we’re painting this ceiling again.|Ju|ew|25
Where on earth did we pack the coffee filters?|xr||25
The new neighbors brought over some homemade jam.|ji|orb|24
Do you know who keeps leaving the gate open?|b|rwb|21
Did they say what day they’re coming to fix the heat?|BO|eaw|23
I sat on the porch for an hour and did nothing.|H||24
Is the tea still okay, or should I make more?|r|eawbs|24
When you say later, do you mean this evening?|F|eaw|21
Can we eat in the kitchen or is the paint still wet?|Ja||25
The bus went right past us, and it was half empty.|b|s|27
Someone left a whole pizza on the seat by the door.|bv|b|27
Can you move your bag a little so I can get by?|bx||24
Nobody told us it was the last stop.|b|o|21
The doors closed on my backpack again this morning.|bz|or|26
It’s only three stops, we could just walk it.|bI|bs|24
I took the wrong train and ended up at the airport.|b|b|26
Don’t sit there, somebody spilled their coffee on it.|br|ohs|26
You can have my seat, I’m getting off at the next stop.|b|bs|27
They moved the bus stop, it’s around the corner now.|bI|ohs|24
Let’s take the stairs, the elevator smells like paint.|uJ|ws|29
It’s pouring out there, just wait another five minutes.|aH|bs|28
Do you have room under there for one more person?|a||24
The bike lane just ends in the middle of nowhere.|I||23
Someone locked their bike to mine, so I’m walking home.|Ik|ors|29
I know a faster way, it goes behind the school.|I|orbs|27
That light takes forever, and nobody’s even coming.|BI|bs|27
We walked past it twice, it doesn’t even have a sign.|TI|s|29
My phone says we’re here, but this is a parking lot.|Ip|ohbs|27
The map wants us to walk straight through the lake.|I|b|22
I only came in for milk, and now I need a cart.|hD|bs|26
Who puts the light bulbs next to the dog food?|BS|or|24
You can go ahead of me, you only have two things.|q|rs|27
The card reader’s down, so it’s cash only today.|DF|wbs|27
They stopped making the good kind, so I got this one.|D|ohbs|28
This coat has pockets inside the pockets.|A|oh|23
Nobody at the desk knew what I was talking about.|E|or|25
Two of everything and one without onions, please.|Ns|b|25
My number is eighty-three, and they just called nineteen.|p|ewbs|30
I filled out the green form, and now they want the blue one.|EJ|ohbs|30
Who keeps taking the stapler off my desk?|E|eawb|22
The meeting ran late, and nobody decided a thing.|EH|bs|25
The printer’s jammed again, and it’s always me.|B|s|24
I’m off at five today, if you want to walk together.|IF|bs|27
Did you get the email, or was it only me?|p|ewbs|23
Someone ate my lunch, and they even washed the box.|sx|wbs|27
What did I miss, besides the free doughnuts?|i|s|22
I wrote the whole thing and forgot to save it.|ER|ob|21
We’ve been here so long, I know all the magazines.|qK|rbs|27
Is someone sitting here, or can I take the chair?|C|s|26
They said ten minutes, and that was an hour ago.|qH|s|23
What time works for you, before or after the game?|FL|s|26
I can’t do Friday, but any night next week is fine.|Fz|s|29
If it rains, we’ll just play cards at my place.|L|eawb|27
There’s room for one more, tell her to come along.|X|ors|25
I’ll call you back, I’m in the middle of a store.|pD|s|23
I called you by accident, it was in my pocket.|pA|s|25
Tell her I said hello, and save me some cake.|iT|wbs|24
Start without me, I’ll be there by the second song.|Hn|ohs|27
I’m two blocks away, order me anything hot.|HO|ohbs|25
The bus left early for once, and I wasn’t on it.|bH|s|26
Just push hard, the door sticks when it’s wet out.|va|ohs|25
Don’t mind the boxes, I’m still unpacking.|x|s|24
We should get going, the last bus is at ten.|b|s|24
You left your scarf here, it’s on the hook by the door.|Av|obs|26
Stay for dinner, there’s way too much rice anyway.|sI|eawbs|27
Careful, it’s heavier on your side than on mine.|x||25
Do you want a hand with that, or are you okay?|x|s|24
That’s three wins in a row, I want a new team.|L|bs|24
Do the rules really say that, or did you make that up?|L|eawbs|26
I fell asleep before they even found the map.|mI|wb|23
That song is from the movie with the talking horse.|nd|or|25
Who picked this movie, and can we start over?|m|ors|23
They keep changing the gate, and nobody says why.|b|eawbs|25
We have nine people, three pizzas and no plates.|NP|ewbs|28
The cheese place lets you taste everything first.|hY|eaw|25
Three weeks of rain, and today I brought sunglasses.|aF|eawbs|28
Would you trade seats with me so I can see the screen?|b|ew|27
Take the train, the freeway’s a mess this time of day.|b|eaws|28
Do we need tickets, or can we pay at the gate?|bD|eaws|24
This place makes the same three things, and they’re all great.|N|eawbs|30
Our plane’s delayed, so we might as well eat.|bS|eaws|23
The machine ate my ticket and beeped at me.|bS|ew|21
Did they say which day, or just the end of the week?|F|eaws|24
The cleaners need a whole week for one pair of jeans.|Ql|ewb|26
Could we please have the table by the heater?|CB|ew|20
There’s six of us, but we can squeeze in at one table.|C|s|28
They gave me decaf by mistake, and I could tell.|r|eaws|26
The paper jammed on page eighty of eighty.|BK|eaw|21
I’ll take three of these and one of the green ones.|J|ew|24
They changed the date, and I’m away that day.|F|eaws|21
We take the same train every day and never say hi.|b|eaw|27
Does this seat lean back, or is it broken?|bB|bs|22
The signs say east, but we’re clearly going west.||ewbs|26
It’s steep, but from up there you can see the whole lake.|I|ewb|25
The museum’s free today, that’s why it’s so full.|DF|ews|26
There’s a turtle on the path, so go around it.|dI|os|23
Is it a real word, or did you make it up again?|L|s|24
The movie isn’t great, but the dog in it is.|md|bs|22
He explains the ending while it’s still playing.|m|w|24
There’s a long line at the door, so go around back.|qv|ors|26
I got the last two rolls before the store closed.|iD|or|27
The lights went out halfway through the haircut.|B|b|22
We don’t know anyone here, so let’s find the food.|XS|rbs|26
Slow down a little, I’ve been in new shoes all day.|A|orbs|26
The small coffee here is the size of a bowl.|rP|ob|24
Is that soup meant to be cold, or did I wait too long?|sq|orbs|29
Not too much sauce on mine, and no tomatoes at all.|jo|orbs|30
The door on the right is broken, pull the other one.|vB|s|25
We walked all over town for one small screw.|BI|or|25
I brought my own fork, so don’t worry about me.|IP|ors|25
Do you know how this folds, or do we just force it?|l|ors|27
Go all the way down to the front, we’re in row two.|mI|orbs|26
Walk on the other side, the road’s all mud.|I|ors|23
The popcorn costs more than both of our tickets.|mb|ohr|26
We all know the chorus and none of the rest.|nS|or|22
They lost my bag, so I need to buy a toothbrush.|xI|rbs|27
I think I left my phone in the back of a cab.|bp||23
Call me when you’re home, it doesn’t matter how late.|TH|obs|25
The boxes go on the floor, not on my chair.|xC|ohs|25
Two more hours to go, and the coffee’s gone.|rN|ohrs|24
I walked into the wrong class and stayed an hour.|HE|ob|25
That’s funny, I was just talking about you.|E||23
The noodle place closed, and now it’s a bank.|Ns|obs|23
Hold the door, I’ve got my arms full of boxes.|vx|ohrs|27
Go on without me, I forgot my card.|kL|ohs|21
Do they allow dogs, or should I go in alone?|d|ohs|24
Do you want to go now, or after one more song?|nN|ohrs|26
Did the show start, or are they still talking?|m|os|23
Whose phone keeps going off during the quiet part?|p|orb|25
I see what you mean, but I’d still take the stairs.|u|ews|26
Fair enough, but I’m still keeping the window seat.|bw||24
Not bad, but the old place made it better.|N|b|22
I don’t mind the rain, it’s the heat I can’t take.|Oa|eawbs|25
Every seat on this side faces the wrong way.|bI|eawb|24
My shopping cart only wants to go left.|DN|oh|21
Why is there one shoe in the middle of the road?|AI||21
Why does it only rain when I wear my good shoes?|aA|rb|25
I stepped in gum, and now I stick to every floor.|u|s|27
I’m at the east gate, under the big green sign.|bJ|ews|24
Turn left at the place with the giant plastic cake.|i||26
Which train do we take if this one’s delayed?|b|eaw|22
Did you see which way the rest of them went?|XS||21
Are these seats taken, or can we squeeze in here?|b|ews|25
Could you wake me up when we’re almost there?|bz|b|21
Did the rain hold off, or did you get soaked?|a|orbs|22
How was the lake, did you freeze or was it nice?|IO|bs|24
Can we feed the sheep, or are they just for petting?|d|ews|24
Let me pay this time, you got the last three.|D|wbs|25
She makes a great cheesecake, but you have to ask.|h|eaws|25
They stayed for the cake and left before the dishes.|XP|wb|23
She says hi, and she wants her green bowl back.|PJ|bs|26
He brought his own cheese, and nobody asked why.|h|rbs|25
I know a place with great tea and no music.|rn|rwb|23
It’s sweet of you to wait, but go ahead and eat.|sS|ewbs|23
She’s leaving next week, so we’re baking a cake.|iF|eaws|25
The email says Tuesday, the calendar says Wednesday.|Fp|bs|29
Did she say a week, or a week from today?|F|eaws|21
Where do we leave the keys when we’re done here?|k|ew|22
She passed, and she only studied for a week.|F|ewb|23
I won a whole cake, and I don’t even like cake.|i|wbs|23
I can play the first page, and then I make it up.|nK|eaws|25
Everyone clapped early, and she kept playing.|nH|ws|25
Do you play for points, or just for the snacks?|LN|s|26
I bowled a four, and that was my best one all night.|Lz|ors|27
I know nothing about golf, and I still won.|L|ohs|23
We got lost in the parking lot for almost an hour.|HI|oh|27
I lost a glove on the bus, did anyone turn it in?|Ab|s|28
My wash is done, and both dryers are broken.|lB|os|26
The dryer only takes quarters, and I’ve got none.|l|obs|27
My old phone still works, it’s just slow and loud.|pB|ors|28
It’s cold outside and boiling in every store.|DO||25
That goose is looking at my sandwich again.|fj||23
Whoever parked here took up two whole spots.|I|ohrb|25
Is it always this slow, or did something fall over?|I|ors|28
There’s a cow standing in the road, so give me a while.|dI|s|27
I’m in the lobby, but it’s the wrong hotel.||s|21
Nobody was home, so I left the box next door.|vx|ors|28
Your phone’s on the floor, it fell out of your coat.|pA|ors|24
Go slow with that box, the bottom’s about to go.|xN|ohrs|26
Do you want something hot, or just some cold water?|VO|ohs|28
I sold two lamps and came home with four more.|DB|orb|26
That movie’s so old, nobody talks in it.|m|ors|22
I saw the whole thing on a plane with no sound.|mb|orb|25
Want to walk over and get it before they close?|DI|or|24
We ordered two large, and they brought us four small.|Nr|ors|26
My fortune cookie was empty, so who knows.|i|ors|25
I’d love to go, but not on a school night.|Fz|os|21
Tomorrow’s no good, how about the day after?|F|ohbs|24
Let’s go before it gets too hot to walk.|IO|or|22
Both of us thought the other one had the tent.|I||21
We forgot the one thing we drove back home for.|R|or|25
I’ve been on hold since noon, and it’s one short song.|pn|ors|29
Hang up and I’ll call you back, I can’t hear a thing.|p|s|26
Please save me a plate, I’m still on the freeway.|Hb|eaws|24
You go ahead, I’m still reading the menu.|N|s|22
We can easily share one, these plates are huge.|P|ewbs|26
Did they change the recipe since the last time?|s||25
I only made it because the train was late too.|bH|wb|24
Do we pay on the way in, or when we leave?|DI|eaws|22
Did they make you wait again, or was it quick?|q|ws|23
Is this the quiet train, or can we eat here?|bS|ews|25
Remind me why we came to this store in the first place.|D|eawb|29
Turns out the party was at the house next door.|Xv|oh|25
How about we just split it and both get fries?|N|oh|24
Text me when you’re past the bridge and I’ll come down.|Ip||27
Hardly anyone knows there’s a park on that roof.|Iu|oh|24
What are the odds we both brought the same salad?|o|ob|23
How come the short line always moves the slowest?|q|or|25
Since when do they charge for tap water in here?|V|b|25
Anybody else getting off at the next one?|b||22
Mind if I sit here until my train comes in?|b||25
Any idea how to get this thing to stop beeping?|b|b|25
Want half of this before I eat the whole thing?|jS|ob|23
Which one of you put pineapple on the order?|NM||22
Who else is going to be at this thing tonight?|F||22
Why did we bring four coolers and only one chair?|IC|or|27
How many more songs until we can sit down?|n|oh|24
How long has that suitcase been going around?|x|ohr|24
What time do they usually run out of doughnuts?|i|o|24
Would it be rude to eat before everyone’s here?|sS|wb|23
Is anybody else’s coffee cold already?|rO||24
The waiter refills my tea every two minutes.|rH|ewb|24
Nobody needs eighteen kinds of cream cheese.|h|ewb|24
She made me taste every cheese on the table.|hC|eaw|23
We shared our train table with somebody’s dog.|dC|eawb|24
Please tell them we’re running a few minutes late.|H|wb|22
Are these free or do we have to pay for each one?|D|ew|24
Could you keep an eye on these bags for me, please?|x|ew|26
Do we leave the tray here or take it back?||eaw|21
Nobody warned me how cold the pool was.|IO|ohr|23
You could fit a whole couch in that bag of yours.|xC|o|25
Every tomato in here tastes like cold water.|oV|rwb|26
I’m almost home, I only need one more thing.||orbs|26
We can take the train, it leaves at a quarter to eight.|by|eawbs|27
Do you want to sit outside, or stay in here?||bs|25
Do you need a hand, or should I leave it there?||s|22
See you at home, I’ll be there around three.|T|wbs|23
Leave it open, I’ll close it later on.|w|bs|21
Do you need more, or is that enough for now?||bs|22
I’m a little late, but I’m almost there now.|H|bs|21
Let’s meet at the station, I’ll wait outside.|Eq|eaws|23
I made too much soup, do you want some of it?|s|obs|23
There’s a park near here, we could walk a bit.|I|wbs|22
I like this place, we should come here more often.||wbs|26
I had a good weekend, I didn’t do a thing.|F|s|22
Let’s do something on Sunday, just not too early.|FH|s|28
I’m making tea, do you want a cup as well?|r|bs|23
I can come by after work if that’s easier.|XE||23
That was nice of them, we should send them a card.|L|s|24
I’ve never been there, what’s it like in the winter?||s|23
I’m not sure yet, can I tell you tomorrow?|F|ohs|23
Would you rather cook or go somewhere tonight?|Fs||22
We talked for two hours and forgot to eat.|SR|ohb|22
I’ll think about it and call you back tomorrow.|pF|oh|23
It’s quiet today, I think everybody’s away.|F|ws|25
I walked home along the river, it was beautiful.|VI|ors|25
The market’s on today, do you want to come along?|DF|ohbs|25
I was going to cook, but let’s just order something.|sN|s|26
I’m learning to bake, so you get to try things.|i|s|25
You were right about that place, the soup is great.|s|bs|25
Let’s leave it for today and go on tomorrow.|F|b|23
I was just about to make some lunch, are you hungry?|sS||28
There’s a nice breeze today, let’s leave the door open.|av|wbs|26
Take your time, we’re not in a hurry today.|HF|eawbs|23
I’d like to learn that, is it very hard?||s|21
We could meet halfway, there’s a café by the bridge.|I|eaws|26
What was that movie called, the one with the island?|mp|s|24
I don’t need much, just a chair and a window.|wC|s|24
Tell me when you’re hungry, and I’ll start cooking.|Ss|s|25
It was a long day, but it was a good one.||s|21
I’d rather walk, it’s only twenty minutes.|IH|s|22
Have you seen that new show everybody talks about?|m|orb|26
I’m going to the store, what else do we need?|D|bs|23
That color is nice, what’s it called again?|Jp|s|23
If you’re cold, there’s a sweater on the chair.|lC||21
I used to come here all the time, it hasn’t changed.||bs|28
Don’t get up, I can reach it from over here.||bs|22
We haven’t talked in weeks, how have you been?||bs|23
My favorite part was the walk back to the train.|Ib|b|24
I’ll bring the salad, could you bring some bread?|oj|s|23
This is my first time here, what should I try?|N|s|26
The park is full of people the second it’s warm.|IO|b|24
I always sleep better when it rains at night.|az|wb|23
Sunday was so slow, I took a nap before lunch.|Fs|ors|28
I like your idea, let’s see what the others say.||ws|25
Nothing much is new here, and how are things with you?||bs|26
There’s a table free outside, should I grab it?|C|s|23
`;

export const LINES = Object.freeze(SAY.trim().split("\n").map((l) => { const [words, about, good, tenths] = l.split("|"); return Object.freeze({ words, about, good, voiceS: tenths / 10 }); }));

const had = new Set(); // since the page was opened: nobody reads the same line twice, until there are no others
/** n lines by chance, no two about the same thing. good: a letter of the list above, for lines that have enough of that sound */
export function drawLines(n, { good = "", random = Math.random } = {}) {
  const fits = LINES.filter((l) => l.good.includes(good)), drawn = [], left = fits.filter((l) => !had.has(l));
  if (left.length < 8 * n) { for (const l of fits) had.delete(l); left.splice(0, left.length, ...fits); }
  while (drawn.length < n) {
    const others = left.filter((l) => !drawn.includes(l) && !drawn.some((d) => [...d.about].some((c) => l.about.includes(c))));
    const l = others[Math.floor(random() * others.length)]; drawn.push(l); had.add(l);
  }
  return drawn;
}
