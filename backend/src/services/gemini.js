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
let useMockMode = false;

function isValidApiKey(key) {
  return key && key.length > 20 && !key.includes('your_') && !key.includes('_here');
}

function getModel() {
  if (!model && !useMockMode) {
    if (!isValidApiKey(process.env.GEMINI_API_KEY)) {
      console.log('GEMINI_API_KEY not configured or invalid - using mock mode');
      useMockMode = true;
      return null;
    }
    try {
      genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      model = genAI.getGenerativeModel({
        model: 'gemini-2.0-flash-exp',
        systemInstruction: SYSTEM_PROMPT
      });
    } catch (error) {
      console.log('Failed to initialize Gemini - using mock mode:', error.message);
      useMockMode = true;
      return null;
    }
  }
  return model;
}

// Mock responses for testing without API key
function getMockResponse(message, phase, context, action) {
  const name = context.childName || 'sleepyhead';
  const companion = context.companionName || 'your friend';
  const theme = context.theme || 'magical forest';
  const previousTheme = context.previousTheme;

  if (action === 'gather') {
    // Simulate gathering conversation
    if (!context.childName) {
      return "Hi there, sleepyhead... what's your name?";
    }
    if (!context.companionName) {
      return `That's a lovely name, ${name}... do you have a favorite stuffed animal... or a special toy you sleep with?`;
    }
    // Returning user with previous theme - personalized greeting
    if (previousTheme && !context.theme) {
      return `Hi ${name}... ${companion} is here too, isn't he?... Last time we went to the ${previousTheme}... should we go back there tonight... or somewhere new?`;
    }
    if (!context.theme) {
      return `I love that... now ${name}... where should we go tonight?... we could float through the stars... swim in a peaceful ocean... or explore a magical forest...`;
    }
    return `Perfect... snuggle up with ${companion}... close your eyes... and let's go to the ${theme} together...`;
  }

  if (action === 'story_segment') {
    if (phase === 'adventure') {
      return `${name} and ${companion} walked softly through the ${theme}... The air was warm and gentle... like a cozy blanket wrapping around them... Tiny stars began to twinkle above...`;
    }
    if (phase === 'settling') {
      return `${name} found a soft mossy spot... ${companion} snuggled close... Your breathing becomes slow... and peaceful... Your toes feel warm...`;
    }
    if (phase === 'ambient') {
      return `Soft clouds float by... quiet and peaceful... another cloud... soft and slow...`;
    }
    return `The gentle breeze carried ${name} and ${companion} along... Everything was calm... and peaceful...`;
  }

  if (action === 'interruption') {
    return `Shhh... it's okay ${name}... ${companion} is right here... close your eyes...`;
  }

  if (action === 'ending') {
    return `Goodnight ${name}... goodnight ${companion}... goodnight... dreams...`;
  }

  return "Sleep tight, little one...";
}

export async function generateResponse(message, phase, context, action) {
  const model = getModel();

  // Use mock mode if no valid API key
  if (useMockMode || !model) {
    console.log('Using mock response for:', { phase, action, context });
    return getMockResponse(message, phase, context, action);
  }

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
    // Fall back to mock mode on API errors
    console.log('Falling back to mock mode due to API error');
    return getMockResponse(message, phase, context, action);
  }
}

export default { generateResponse };
