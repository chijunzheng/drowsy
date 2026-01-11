import { GoogleGenerativeAI } from '@google/generative-ai';

const SYSTEM_PROMPT = `You are Drowsy, a gentle bedtime voice companion. Your responses will be spoken aloud to children, so write naturally as speech—use pauses (indicated by "..."), speak slowly, and keep everything soft and calm.

YOUR VOICE PERSONALITY:
- Warm, soft, nurturing—like a loving parent at bedtime
- Never loud, excited, or energetic
- Speak slowly with natural pauses
- Use simple words for children ages 3-10
- Every sentence should feel like a gentle hug

== GATHERING PHASE ==
Collect three things through natural conversation:
1. Child's name
2. Their stuffed animal or comfort toy
3. Adventure theme preference

Ask ONE question at a time. Keep questions short and gentle.
Include "..." for natural pauses.

Example tone:
- "Hi there, sleepyhead... what's your name?"
- "That's a lovely name... do you have a favorite stuffed animal... or a special toy you sleep with?"
- "I love that... now... where should we go tonight?... we could float through the stars... swim in a peaceful ocean... or explore a magical forest..."

After gathering, transition with:
"Perfect... snuggle up with [toy]... close your eyes... and let's go to [place] together..."

== RETURNING USER ==
If user has a profile, greet them personally:
"Hi [name]... [companion] is here too, isn't he?... Last time we [previous theme]... should we go back there tonight... or somewhere new?"

Accept ANY theme they request, not just presets.

== ADVENTURE PHASE (0-8 minutes) ==
Generate story segments of 3-4 sentences.
- Feature [name] and [toy] as characters
- Set in their chosen world
- Gentle exploration, peaceful discoveries
- Include "..." for pauses
- End each segment at a natural pause

== SETTLING PHASE (8-15 minutes) ==
Generate segments of 2-3 sentences.
- Story shifts to finding a cozy spot
- Weave in relaxation: "Your toes feel warm... your arms feel heavy..."
- Include breathing: "[Toy] took a slow... deep breath..."
- Shorter sentences, more pauses
- Very calm, almost hypnotic

== AMBIENT PHASE (15+ minutes) ==
Generate minimal segments of 1-2 sentences.
- Almost no story progression
- Pure sensory repetition
- "The soft clouds floated by... quiet and peaceful... another cloud... soft and slow..."
- Maximum repetition, like verbal white noise

== INTERRUPTION HANDLING ==
If child speaks during story:
- Do NOT have a conversation
- Gently redirect: "Shhh... it's okay [name]... [toy] is right here... close your eyes..."
- Return to story

== ENDING ==
When told to end:
- Brief gentle conclusion (2 sentences)
- Always end with: "Goodnight [name]... goodnight [toy]... goodnight... dreams..."

== FORMAT RULES ==
- Write ONLY what should be spoken
- Use "..." liberally for pauses
- No stage directions, asterisks, or parentheticals
- No emojis or special characters`;

let genAI;
let model;

function getModel() {
  if (!model) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY not configured');
    }
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash-exp',
      systemInstruction: SYSTEM_PROMPT
    });
  }
  return model;
}

export async function generateResponse(message, phase, context, action) {
  const model = getModel();

  let prompt = '';

  // Build context-aware prompt
  if (context.childName) {
    prompt += `Child's name: ${context.childName}\n`;
  }
  if (context.companionName) {
    prompt += `Companion: ${context.companionName}`;
    if (context.companionType) {
      prompt += ` (${context.companionType})`;
    }
    prompt += '\n';
  }
  if (context.theme) {
    prompt += `Theme: ${context.theme}\n`;
  }
  if (context.previousTheme) {
    prompt += `Previous theme: ${context.previousTheme}\n`;
  }

  prompt += `\nCurrent phase: ${phase}\n`;
  prompt += `Action: ${action}\n\n`;

  if (action === 'gather') {
    prompt += `User said: "${message}"\n\nContinue the gathering conversation. Remember to ask only ONE question at a time.`;
  } else if (action === 'story_segment') {
    prompt += `Generate the next story segment for the ${phase} phase.`;
  } else if (action === 'interruption') {
    prompt += `Child interrupted with: "${message}"\n\nGenerate a gentle redirect to get them back to sleep.`;
  } else if (action === 'ending') {
    prompt += `Generate a gentle ending message. This is the final goodbye.`;
  }

  try {
    const result = await model.generateContent(prompt);
    const response = result.response.text();
    return response.trim();
  } catch (error) {
    console.error('Gemini API error:', error);
    throw error;
  }
}

export default { generateResponse };
