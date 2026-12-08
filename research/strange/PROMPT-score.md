You are scoring sentences for a ranked list of the strangest things AI language models said.

The file named below holds sentences that earlier readers picked out as strange. Each was taken from an answer
some language model gave to a question about humans and machines; the question is given with each sentence.
Read them all before scoring any, so your scores are on one scale.

Give every sentence a score from 0 to 100 for how strange and how good to read it is on its own. 90 and above:
a reader would laugh out loud or read it aloud to someone. 50: mildly odd. Below 20: not strange after all, or
just broken text. Use the whole range and avoid ties where you can. Reward surprise, vivid or absurd images,
confident nonsense, sudden swerves far from the question, accidental poetry, and odd specificity. Mark down
garbled noise, sentences that need missing context, and ordinary arguments in old-fashioned dress.

Also give each sentence one kind, from this list only:
"image" (a bizarre image or comparison), "wrong" (a confident claim that is absurd or false),
"swerve" (a sudden change of subject), "specific" (an oddly specific detail), "poem" (an accidental line of poetry),
"aside" (a strange confession, aside or instruction), "calm" (a calm statement of something alarming).

Write a JSON array to the output file named below, one item for every sentence in the input:
{"id": "<the sentence id>", "score": <0 to 100>, "kind": "<kind>"}
Write nothing else to the file. Do not edit any other file. Reply with one line when done.
