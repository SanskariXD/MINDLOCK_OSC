export const chapters=[
 ['The night shift','watch recall','Count the frames that show a person in the corridor. You can pause the recording.'],
 ['Behind closed doors','lab','Examine the printer proof, the watch, the inventory prints and the corridor cassette.'],
 ['The missing connection','archive','Inspect the print under the safelight. Look behind card 17 for a maintenance ticket.'],
 ['Three different truths','voices','A statement may mix two sources. Ask whether each part was seen, remembered or repeated.'],
 ['Under pressure','talk','Let each person tell their story. Ask about a single detail without suggesting what happened.'],
 ['The deduction room','links order counter recover drive','Check the timestamps in your notebook. A card can only establish what was actually recorded.'],
 ['The reveal','verdict red ethics end report','Compare your first account, the witness statements and the original film. What can each source prove?']
]
export const chapterOf=p=>Math.max(0,chapters.findIndex(c=>c[1].split(' ').includes(p)))
export const camera=[
 'A lone figure approaches. The bench and the space beside the glass are empty.',
 'The figure is closer, with pale paper in hand. A metal trolley is beside the glass.',
 'The figure raises a card at the door. The trolley is still there. A flat item is under one arm.',
 'Light comes through the open door. Nobody is in the hall. A pale rectangle rests on the bench. The trolley remains.'
]
export const notes={
 count:['Camera 04','23:14 · A figure raises a card at the door of 402. Three of the four frames contain the figure.'],
 shift:['A second movement','An empty trolley first appears in frame 2. The frames never show who moved it.'],
 bench:['An object left behind','The final frame shows a flat, pale rectangle on the bench. No contents can be seen.'],
 terminal:['Local activity log','23:23 · The monograph folder was erased locally. The network cable was out from 21:00. A corridor router restarted at 23:30.'],
 print:['Appendix B, p. 14','23:05 · A 42-page proof from Julian’s office. The same Year 2 interview, ID 17, appears under two participant numbers. A note asks for time to check.'],
 drawer:['Inventory photographs','The SSD case has a corner notch and two rivets. Checked into the safe by E. Vance at 22:48. File listed as the sole offline backup.'],
 safe:['Safe register','23:26 · A valid shared code opened the safe, three minutes after the deletion. The SSD cradle is empty.'],
 cue:['Research reel 17','The archive indexes the experiment by a recorded word response. The response to “cold” was “glass”.'],
 key:['Cross-index card','GLASS · Card 17. Researcher’s note requests a second count of the Year 2 interviews before the fellowship review. Maintenance ticket 884 is tucked behind it.'],
 tag:['Maintenance ticket 884','16:30 · J. Mercer countersigned the outage for thermal incubator B-4. Unplugged until Friday. Facilities holds the key.'],
 maya:['Maya’s departure','19:02 · Maya signed out. The guard at the gate recorded her return of the lab pass. The remark about an envelope came later, over the phone.'],
 vance:['Supervisor’s message','22:49 · Vance sent Julian a deadline. “Explain the duplicate before nine or I will recommend withdrawing the fellowship.”'],
 julian:['The last visit','23:14–23:42 · Julian says he went back for a proof. The entrance reader records his personal card. He recognises the trolley from other nights.'],
 askM:['Gate receipt','Maya’s receipt and the guard’s register agree on 19:02. Her later account relies partly on someone else.'],
 askV:['Review brief','The panel required a correction plan by 09:00. The threat to the fellowship came from Vance.'],
 askJ:['A clipping','Julian produces a page clipping matching the repeat on page 14. His pencil note reads “I only need one more night.”'],
 drive:['Backup recovered','A black drive with the recorded notch and inventory serial ML-17 was recovered inside B-4. The institute logged its transfer.']
}
export const questions={}
function q(id,concept,title,options,correct,why,deep,pitfalls=[],half=-1){questions[id]={id,concept,title,options,correct,why,deep,pitfalls,half}}
q('count','Working memory','In how many frames did you see the person in the corridor?',
 ['Two frames','Three frames','Four frames'],1,
 'The person appears in the first three frames. Keeping a running total while you scan for movement uses working memory.',
 'Short-term memory holds information briefly. Working memory also lets you update it, as you did when you changed the count. One trial cannot measure your capacity.',
 ['The distant silhouette in the first frame is easy to miss.','','The light in the last frame marks an open door. The person is already out of sight.'])
q('shift','Selective attention','What first appeared beside the glass between frames one and two?',
 ['A metal trolley','A second person','An open umbrella','I didn’t notice a change'],0,
 'A trolley appeared on the left. Tracking the figure directs limited attention away from that part of the scene.',
 'Missing a visual change across views is called change blindness. Here the frames jump in time. Even a careful observer cannot tell who moved the trolley.',
 ['','There’s a chair behind the glass. No second person is visible.','Rain can make an umbrella feel like a good fit. Look at the two shelves.','An honest gap is useful. Flag it for a second viewing.'])
q('bench','Observation and inference','What could you verify on the bench in the last frame?',
 ['A sealed pack of research notes','A portable drive with its cable','A flat, pale rectangle'],2,
 'The outline is visible. The contents are hidden. In perception, prior knowledge helps us recognise patterns and can also fill in missing detail.',
 'This is top-down processing. An object may look like a familiar envelope. Record the visible properties separately so someone else can test your interpretation.',
 ['You would need to see the seal and the pages.','Knowing a drive is missing may bring that shape to mind.'])
q('print','Confirmation bias','What should be checked before calling the duplicate deliberate?',
 ['Whether the original recording was counted twice','Whether Julian looked nervous at review','Whether Maya has made a mistake before'],0,
 'The repeated ID gives you a question to test against the original records. A copying error and deliberate fabrication can produce the same two rows.',
 'Confirmation bias can shape the evidence you seek. Write a prediction for an alternative explanation before requesting the source recording.',
 ['','Nerves cannot distinguish a copying error from fabrication.','A past error would tell you little about the origin of these rows.'])
q('terminal','Causal reasoning','Which account fits the order of events?',
 ['The corridor outage erased the file','The file was erased locally before the outage','A remote visitor erased it at 23:30'],1,
 'The console records a local deletion at 23:23. The corridor outage came seven minutes later. Causes must precede their effects.',
 'Temporal order is necessary for this causal claim, but it cannot identify a person. Even a logged-in user name would need corroboration.',
 ['The later restart cannot initiate an earlier deletion.','','Compare the time of the deletion with the network status.'])
q('drawer','Size and shape constancy','Which comparison best identifies the case in the second photograph?',
 ['Its width on the page','How dark its surface looks','The corner notch and spacing of its rivets'],2,
 'The far case looks smaller and its rectangular face looks narrower at an angle. The notch and the two rivets keep the same layout.',
 'Size constancy helps us perceive stable size across distances. Shape constancy helps across viewpoints. Compare against a known scale, then verify the serial before identifying any particular device.',
 ['Distance changes projected width.','Lighting changes surface brightness.'])
q('safe','Auditory perception','Which reference has the same sequence as the hallway recording?',
 ['Printer feed','Safe latch','Door chime'],1,
 'Two high clicks followed by a delayed low clunk match the safe. Our hearing groups sounds by timing and pitch even when their loudness changes.',
 'Source identification in a recording is uncertain. A second source, the safe register, independently records a valid code at 23:26. The code was shared.',
 ['The printer ends on a high sound.','','The door chime begins low.'])
q('cue','Word association','Which word belongs on the archive request for reel 17?',
 ['Ice','Glass','Winter'],1,
 'The recorded response to “cold” was “glass”. A cue can bring different words to mind for different people. The librarian filed the response exactly as spoken.',
 'Free association and a constrained retrieval task answer different questions. A single word cannot reveal guilt, personality or a hidden motive.',
 ['Ice is a plausible association. This index uses the recorded response.','','Winter fits the cue, but the speaker went elsewhere.'])
q('key','Problem solving and semantic memory','What one word completes all three entries on the index card?',
 ['Key','Note','Scale','Code'],0,
 'A piano has keys, a map can have a key, and a lock takes a key. General knowledge of these meanings is part of long-term semantic memory.',
 'Solving this requires shifting between meanings. Fixation on the musical sense makes the map and lock difficult to connect. Test each candidate against every constraint.',
 ['','Note fits a piano, but “lock note” does not solve the card.','Scale fits two clues. Check the lock as well.','Code can fit a lock, but the piano clue needs another reading.'])
q('tag','Mental set','Why might someone pick a disused incubator to hide a drive?',
 ['An incubator must be warm enough to erase it','A metal door guarantees nobody can find it','An unplugged unit can serve as an ordinary cupboard'],2,
 'The tag confirms that power is disconnected. Treating the unit as storage requires seeing past its usual function.',
 'Functional fixedness narrows the uses that come to mind for familiar objects. This clue suggests a place to search. It does not establish that anything is inside.',
 ['The tag says it is disconnected.','A metal door tells us little about who might open it.'])

export const people={
 maya:{name:'Maya Lin',role:'Research assistant',time:'07:10',q:'askM',
 lines:['At the gate I had to go back for my umbrella. I remember because the guard made me sign twice. It was just after seven.','Later I was on the phone with the night porter. He said there was a red envelope on the bench. Now I can almost see it myself.'],
 opening:'Everyone keeps asking about that envelope. I have told the story so many times I can picture the fold.',
 replies:['I didn’t say I saw it. Why are you putting me back in that corridor?','The guard tore the receipt in half. I kept my half. Here. I was on the bus when the porter called.','Yes, there’s a receipt. You can check the date on it.'],
 repair:'I should separate those things. I was already outside at seven. The words about the bench came over the phone.',
 record:'The guard’s register and Maya’s receipt both show 19:02.'},
 vance:{name:'Dr Eleanor Vance',role:'Principal investigator',time:'07:25',q:'askV',
 lines:['I put the backup away at 22:48. I’ve done that every evening for four years. Yesterday the seal snagged my sleeve.','I sent Julian a message a minute later. I said the panel would want an explanation by nine. That was the gist of it.'],
 opening:'There’s a process for counting interviews. The committee can tell you all about the rules.',
 replies:['Of course there are regulations. That was your question, wasn’t it?','I never said I wanted him gone. You can read the message yourself.','I was frightened of losing the grant. They wanted a plan. I added the warning about his fellowship.'],
 repair:'I have the sent message here. I made the consequence sound final. The panel had asked for a correction plan.',
 record:'The panel brief mentions a plan. Vance’s message adds the risk of losing the fellowship.'},
 julian:{name:'Julian Mercer',role:'Doctoral fellow',time:'07:40',q:'askJ',
 lines:['I was in 402 for a proof. I went in at about quarter past eleven and left before midnight. The cart was already by the glass. It’s always there.','When I think of that corridor I see the cart, the vending machine, the light over the door. I couldn’t swear which night that picture is from.'],
 opening:'If the review goes ahead with those figures, four years of work are gone. Delaying it would protect everyone here.',
 replies:['I found the same voice twice. I’d signed off the table myself. I wrote this in the margin. I needed a night to check it.','Yes, I printed it. That’s my handwriting. I don’t want to say anything else.','You’ve decided why I went back. What am I supposed to add?'],
 repair:'I can give you this part of the proof. The pencil line under the counts is mine.',
 record:'A torn margin fits the proof. In pencil it reads “I only need one more night.”'}
}
q('maya','Source monitoring','Which detail can Maya report from her own experience?',
 ['The colour of the object','Who left it on the bench','What happened at the gate'],2,
 'Maya remembers signing at the gate. She heard the bench story over the phone. Source monitoring means tracking how a detail came to you.',
 'Repeatedly imagining a scene can make it feel familiar. A vivid image does not establish direct experience. Ask for a source before asking for more detail.',
 ['She explicitly credits the porter.','The call described a bench, without naming the person.'])
q('vance','Reconstructive memory','How would you check the precise consequence Vance gave Julian?',
 ['Read the time-stamped message','Ask her to repeat it until the words settle','Ask Julian how strict she usually is'],0,
 'Memory often keeps the gist and fills in details later. Vance remembers the deadline. Her message also threatened Julian’s fellowship.',
 'Retrieval can reconstruct an episode from fragments and expectations. An omission can come from memory, self-presentation or both. This one exchange cannot settle which.',
 ['','Repeating a summary can make that version more familiar.','Her usual manner cannot supply the exact words.'])
q('julian','Episodic and semantic memory','Which part of Julian’s account needs a check against that particular night?',
 ['That the corridor has a vending machine','That the trolley was already there when he approached','That he knows the layout'],1,
 'Knowing the usual layout is semantic memory. Remembering this one visit is episodic memory. Julian’s familiar picture of the trolley needs a check against the film.',
 'Both are forms of long-term declarative memory. Frame one has no visible trolley. It appears by frame two. The gap alone cannot establish dishonesty.',
 ['The machine is fixed and visible throughout.','','Knowing the layout is compatible with the images.'])
q('askM','Leading questions','How will you follow up with Maya?',
 ['“You saw him drop it before you left, didn’t you?”','“Talk me through leaving the lab, in your own words.”','“Do you still have your gate receipt?”'],1,
 'An open invitation lets Maya separate what she experienced from what she heard. New information in a question can influence a later account.',
 'A focused check is useful after free recall. The misinformation effect describes how later information can alter a report of an earlier event. This exercise cannot show it happened to any one player.',
 ['That question tells Maya someone dropped it and suggests she saw it. She could repeat those details back to you.','','The receipt is useful. First give her space to explain the sequence.'],2)
q('askV','Intellectualization','How will you respond to Vance?',
 ['“Is there a written policy for a repeat count?”','“So you threatened him because you wanted him out?”','“What was going through your mind when you wrote to him?”'],2,
 'Focusing on rules can help us avoid a painful feeling. Psychologists call this intellectualization. Vance started with rules. An open question let her talk about fear.',
 'The policy may be relevant in its own right. One formal answer cannot establish a defence mechanism. In a hierarchy, ask whose expectations carried consequences.',
 ['Asking about policy lets Vance stay with rules. Ask about her decision to send the message.','This supplies a motive and invites a defensive reply.'],0)
q('askJ','Rationalization','Which question can explore Julian’s explanation without endorsing it?',
 ['“It sounds like a lot was at stake. What happened when you saw the figures?”','“Did you print that page?”','“So you hid the mistake to save your career?”'],0,
 'Julian says a delay would protect everyone. Rationalization means giving a comfortable reason for a hard choice. Listening first helped us hear what he feared losing.',
 'He may sincerely care about the team and fear for his own future. His statement alone cannot settle his motive. Compare it with the warning and his handwritten note.',
 ['','A yes or no can tell you who printed it. It gives Julian little room to explain his reaction.','This presents your own conclusion as if he had supplied it.'],1)
export const pairs=[
 ['Local deletion','23:23 · Console log','Cable disconnected','Since 21:00 · Workstation','Test an idea by asking what it would require. A remote command needs a connection. This computer was offline when someone erased the file.'],
 ['Missing backup','22:48 · SSD sealed','Safe opened','23:26 · Shared code','Corroboration means checking one record against another. The inventory puts the drive in the safe. The access log shows a chance to remove it at 23:26.'],
 ['Duplicate count','23:05 · Page 14','Review deadline','09:00 · Fellowship at risk','People may take risks to avoid a loss. Vance’s warning gives Julian a reason to want more time. We still need evidence of what he did.']
]
for(const [i,p] of pairs.entries())q('link'+i,['Testing opportunity','Corroboration','Motive and evidence'][i],['Could someone erase the file from home?','How could the backup leave storage?','What could make a delay attractive?'][i],
 ['Supported link','Unverified link'],0,p[4],
 ['A rival explanation needs a mechanism consistent with the connection status and time.','Independent records can converge on an opportunity without identifying an actor.','A threat can change incentives. Establishing a motive alone cannot establish an action.'][i],['','That pairing leaves a gap in this specific claim.'])
export const order=[['22:48','Vance seals the backup'],['23:05','The proof prints'],['23:14','Mercer’s card is read'],['23:23','The folder is erased'],['23:26','The safe opens'],['23:42','Mercer’s card exits']]
q('order','Temporal organisation','Rebuild the night',['Exact sequence','Sequence revised'],0,'Laying out a timeline frees up working memory. Julian’s visit spans both events. First the file was erased at 23:23, then the safe opened at 23:26.',
 'External timelines reduce the load on working memory. They also expose gaps. Reader records track a credential, so check them against Julian’s own account.',['','At least one event is out of order. Compare the times in the verified sequence.'])
q('counter','Confirmation bias','What weakens the claim that the code identifies Julian?',
 ['Vance warned him about his funding','Four people knew the same code','His card entered the lab'],1,
 'Confirmation bias makes supporting clues easier to notice. Look for a fact that could change your mind. Any of four people could have used this code.',
 'Testing a theory by seeking evidence against it is called disconfirmation. The code shows that somebody got in. An independent record could help identify them.',
 ['A reason to delay the review tells us nothing about who knew the code.','','His card places him at the lab. Could someone else also have opened the safe?'])
q('recover','Means–ends analysis','Where will you ask facilities to look first?',
 ['The printer’s paper tray','The archive card drawer','The unplugged incubator'],2,
 'Break a big problem into smaller ones. First find an unused hiding place Julian knew about. Then check whether the drive inside matches the inventory.',
 'Means–ends analysis breaks a large goal into smaller steps. Selecting a promising location is one step. Matching the recovered item to the inventory is another.',
 ['The printer was in use that night.','The drawers are part of an active filing system.'])
q('verdict','Psychosocial perspective','Which account best fits the evidence so far?',
 ['Maya erased the file from home to delay the review.','Julian hid the backup to buy more time to check the duplicate.','Vance hid the backup to protect her research grant.'],1,
 'Julian knew about B-4 and was in the lab. Add the pressure from his supervisor and we can understand why he might risk hiding the drive.',
 'A psychosocial account connects a person’s experience with the social pressures around them. Fear helps explain a choice. It does not justify hiding research data.',
 ['The computer was offline. Maya’s call cannot explain a local deletion.','','Vance feared losing her grant. The repair ticket and the later visit point to someone else.'])
q('red','Memory for sources','Where did the description “red envelope” first enter the case evidence?',
 ['The camera recording','Maya quoting the porter','The printout on Julian’s desk','The inventory photographs'],1,
 'The porter supplied the colour. Maya repeated it. After hearing a detail several times, we can mistake a familiar story for something we saw.',
 'A later suggestion can compete with an earlier memory. This is a demonstration of source uncertainty, not a controlled experiment. Your choice cannot diagnose a memory problem.',
 ['The film is black and white. It cannot tell us the colour.','','The proof concerns duplicate interviews.','The inventory describes the backup case.'])
q('ethics','Accountability and research ethics','What should your handover recommend?',
 ['Preserve the originals, document the repeat and request an independent review.','Correct the table quietly so the review can proceed.','Publish the interview notes to let the department decide.'],0,
 'Protect the original records and limit access. An independent check can distinguish an error in the table from the later concealment and give everyone a fair hearing.',
 'Keep observations, interpretations and recommendations distinct. In this fictional institute, the review panel handles a correction, a conduct inquiry and student support separately.',
 ['','Quiet changes would erase the history people need to check.','Raw interviews could expose participants and distort the review.'])
export const groups=[['count','shift','bench'],['print','terminal','drawer','safe'],['cue','key','tag'],['maya','vance','julian'],['askM','askV','askJ'],['link0','link1','link2','order','counter','recover'],['verdict','red','ethics']]
export const ids=groups.flat()
// Numeric picks remain valid for old saves. A corrected answer preserves both choices.
export function isCorrection(id,value){
 const q=questions[id],m=typeof value==='string'&&/^retry:([0-9]):([0-9])$/.exec(value)
 return !!(m&&Number(m[1])<q.options.length&&Number(m[1])!==q.correct&&Number(m[2])===q.correct)
}
export const initialPick=(id,value)=>isCorrection(id,value)?Number(value.split(':')[1]):value
export function points(id,pick){const q=questions[id];return isCorrection(id,pick)?20:!Number.isInteger(pick)||pick<0||pick>=q.options.length?0:pick===q.correct?40:pick===q.half?20:0}
export const score=a=>ids.reduce((n,k)=>n+points(k,a[k]),0)
export const maxScore=ids.length*40
export function validate(a){return a && typeof a==='object' && !Array.isArray(a) && Object.keys(a).length===ids.length && ids.every(k=>isCorrection(k,a[k])||Number.isInteger(a[k])&&a[k]>=0&&a[k]<questions[k].options.length)}
export const sources=[
 ['OpenStax · How Memory Functions','https://openstax.org/books/psychology-2e/pages/8-1-how-memory-functions'],
 ['OpenStax · Problems with Memory','https://openstax.org/books/psychology-2e/pages/8-3-problems-with-memory'],
 ['OpenStax · What Is Social Psychology?','https://openstax.org/books/psychology-2e/pages/12-1-what-is-social-psychology'],
 ...['word-association-test','source-monitoring','perceptual-constancy','selective-attention','psychosocial','intellectualization','rationalization'].map(t=>['APA Dictionary · '+t.replaceAll('-',' '),'https://dictionary.apa.org/'+t])
]
