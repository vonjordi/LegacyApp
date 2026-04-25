import {
  Template,
  TemplateCategory,
  TemplateSection,
  AIPrompt,
} from '../types';
import { colorSchemes } from '../theme/colors';

// ============================================
// TEMPLATE IMAGES
// ============================================

const templateImages = {
  life_story: require('../assets/images/template_life_story.png'),
  children_letter: require('../assets/images/template_children_letter.png'),
  family_traditions: require('../assets/images/template_family_traditions.png'),
  career_journey: require('../assets/images/template_career_journey.png'),
  gratitude: require('../assets/images/template_gratitude.png'),
  advice_future: require('../assets/images/template_advice_future.png'),
  blank_canvas: require('../assets/images/template_blank_canvas.png'),
};

// ============================================
// TEMPLATE DATA
// ============================================

const templates: Template[] = [
  // 1. My Life Story
  {
    id: 'template_001',
    name: 'My Life Story',
    description: 'Share the journey of your life, from childhood to present day',
    category: TemplateCategory.LIFE_STORY,
    colorScheme: colorSchemes[0], // Ocean
    estimatedTime: 75,
    isPremium: false,
    image: templateImages.life_story,
    sections: [
      {
        id: 'section_001_01',
        title: 'Childhood Memories',
        description: 'Where it all began',
        order: 1,
        prompts: [
          {
            id: 'prompt_001_01_01',
            question: 'Where were you born and raised?',
            placeholder: 'I was born in...',
            suggestions: [
              'Describe the town or city',
              'What was your home like?',
              'Who lived with you?',
            ],
          },
          {
            id: 'prompt_001_01_02',
            question: 'What is your earliest memory?',
            placeholder: 'I remember...',
            suggestions: [
              'How old were you?',
              'Who was there?',
              'Why does this memory stand out?',
            ],
          },
          {
            id: 'prompt_001_01_03',
            question: 'What were you like as a child?',
            placeholder: 'As a child, I was...',
            suggestions: [
              'What did you enjoy doing?',
              'What were your favorite games or activities?',
              'Were you quiet, energetic, curious?',
            ],
          },
        ],
      },
      {
        id: 'section_001_02',
        title: 'Family & Upbringing',
        description: 'The people who shaped you',
        order: 2,
        prompts: [
          {
            id: 'prompt_001_02_01',
            question: 'Tell me about your parents and siblings',
            placeholder: 'My family consisted of...',
            suggestions: [
              'What were they like?',
              'What are your favorite memories together?',
              'How did they influence who you became?',
            ],
          },
          {
            id: 'prompt_001_02_02',
            question: 'What traditions or values did your family have?',
            placeholder: 'In our family, we...',
            suggestions: [
              'Were there special celebrations or rituals?',
              'What lessons did your parents teach you?',
              'What values were most important?',
            ],
          },
        ],
      },
      {
        id: 'section_001_03',
        title: 'Major Life Events',
        description: 'Key moments that defined your path',
        order: 3,
        prompts: [
          {
            id: 'prompt_001_03_01',
            question: 'What major events shaped your life?',
            placeholder: 'A turning point in my life was...',
            suggestions: [
              'Graduations, marriages, career changes?',
              'Challenges you overcame?',
              'Unexpected opportunities?',
            ],
          },
        ],
      },
      {
        id: 'section_001_04',
        title: 'Lessons Learned',
        description: 'Wisdom gained through the years',
        order: 4,
        prompts: [
          {
            id: 'prompt_001_04_01',
            question: 'What are the most important lessons life has taught you?',
            placeholder: 'Over the years, I have learned...',
            suggestions: [
              'What advice would you give your younger self?',
              'What do you know now that you wish you knew then?',
              'What principles guide your life?',
            ],
          },
        ],
      },
    ],
  },

  // 2. Letter to My Children
  {
    id: 'template_002',
    name: 'Letter to My Children',
    description: 'A heartfelt letter sharing memories, love, and advice',
    category: TemplateCategory.LOVE_LETTER,
    colorScheme: colorSchemes[1], // Sunset
    estimatedTime: 40,
    isPremium: false,
    image: templateImages.children_letter,
    sections: [
      {
        id: 'section_002_01',
        title: 'Opening Thoughts',
        description: 'Begin your letter',
        order: 1,
        prompts: [
          {
            id: 'prompt_002_01_01',
            question: 'How do you want to begin this letter?',
            placeholder: 'Dear...',
            suggestions: [
              'Express why you\'re writing this',
              'Share what they mean to you',
              'Set the tone with love and warmth',
            ],
          },
        ],
      },
      {
        id: 'section_002_02',
        title: 'Favorite Memories Together',
        description: 'Cherished moments',
        order: 2,
        prompts: [
          {
            id: 'prompt_002_02_01',
            question: 'What are your favorite memories with your children?',
            placeholder: 'I will always remember when...',
            suggestions: [
              'Special moments, big or small',
              'Times that made you laugh',
              'Proud moments',
            ],
          },
        ],
      },
      {
        id: 'section_002_03',
        title: 'Life Advice',
        description: 'Wisdom to guide them',
        order: 3,
        prompts: [
          {
            id: 'prompt_002_03_01',
            question: 'What advice do you want to share with them?',
            placeholder: 'I hope you always remember to...',
            suggestions: [
              'About relationships and love',
              'About work and purpose',
              'About challenges and resilience',
            ],
          },
        ],
      },
      {
        id: 'section_002_04',
        title: 'Values & Hopes',
        description: 'What you hope for their future',
        order: 4,
        prompts: [
          {
            id: 'prompt_002_04_01',
            question: 'What do you hope for their future?',
            placeholder: 'My hope for you is...',
            suggestions: [
              'What kind of life do you envision for them?',
              'What values do you hope they carry forward?',
              'What would make you proud?',
            ],
          },
        ],
      },
      {
        id: 'section_002_05',
        title: 'Closing',
        description: 'Final thoughts',
        order: 5,
        prompts: [
          {
            id: 'prompt_002_05_01',
            question: 'How do you want to close this letter?',
            placeholder: 'Always remember...',
            suggestions: [
              'Express your love',
              'Leave them with encouragement',
              'Share a final blessing or wish',
            ],
          },
        ],
      },
    ],
  },

  // 3. Family Traditions
  {
    id: 'template_003',
    name: 'Family Traditions',
    description: 'Preserve family customs, recipes, and stories for future generations',
    category: TemplateCategory.FAMILY_HISTORY,
    colorScheme: colorSchemes[2], // Forest
    estimatedTime: 50,
    isPremium: false,
    image: templateImages.family_traditions,
    sections: [
      {
        id: 'section_003_01',
        title: 'Origins',
        description: 'Where our traditions come from',
        order: 1,
        prompts: [
          {
            id: 'prompt_003_01_01',
            question: 'Where did your family traditions originate?',
            placeholder: 'Our family traditions come from...',
            suggestions: [
              'Cultural heritage',
              'Ancestors who started them',
              'Countries or regions of origin',
            ],
          },
        ],
      },
      {
        id: 'section_003_02',
        title: 'Celebrations & Holidays',
        description: 'How we celebrate together',
        order: 2,
        prompts: [
          {
            id: 'prompt_003_02_01',
            question: 'How does your family celebrate special occasions?',
            placeholder: 'During holidays, we always...',
            suggestions: [
              'Special meals or foods',
              'Unique rituals or customs',
              'Who attends and their roles',
            ],
          },
        ],
      },
      {
        id: 'section_003_03',
        title: 'Recipes & Foods',
        description: 'Family recipes and food traditions',
        order: 3,
        prompts: [
          {
            id: 'prompt_003_03_01',
            question: 'What are your family\'s special recipes or foods?',
            placeholder: 'One recipe that has been passed down is...',
            suggestions: [
              'Who taught you this recipe?',
              'When is it traditionally made?',
              'What memories are attached to it?',
            ],
          },
        ],
      },
      {
        id: 'section_003_04',
        title: 'Passing It On',
        description: 'Keeping traditions alive',
        order: 4,
        prompts: [
          {
            id: 'prompt_003_04_01',
            question: 'What do you want future generations to know about these traditions?',
            placeholder: 'I hope that future generations will...',
            suggestions: [
              'Why these traditions matter',
              'How to keep them alive',
              'The meaning behind each tradition',
            ],
          },
        ],
      },
    ],
  },

  // 4. Career Journey
  {
    id: 'template_004',
    name: 'Career Journey',
    description: 'Document your professional path, challenges, and achievements',
    category: TemplateCategory.CAREER_JOURNEY,
    colorScheme: colorSchemes[1], // Sunset
    estimatedTime: 55,
    isPremium: false,
    image: templateImages.career_journey,
    sections: [
      {
        id: 'section_004_01',
        title: 'Early Days',
        description: 'How your career began',
        order: 1,
        prompts: [
          {
            id: 'prompt_004_01_01',
            question: 'How did you start your career?',
            placeholder: 'My first job was...',
            suggestions: [
              'What inspired this path?',
              'How did you get your first opportunity?',
              'What were your initial goals?',
            ],
          },
        ],
      },
      {
        id: 'section_004_02',
        title: 'Key Milestones',
        description: 'Important moments in your career',
        order: 2,
        prompts: [
          {
            id: 'prompt_004_02_01',
            question: 'What were the key milestones in your career?',
            placeholder: 'A major milestone was when...',
            suggestions: [
              'Promotions or new roles',
              'Projects you\'re proud of',
              'Skills you developed',
            ],
          },
        ],
      },
      {
        id: 'section_004_03',
        title: 'Challenges Overcome',
        description: 'Obstacles you faced',
        order: 3,
        prompts: [
          {
            id: 'prompt_004_03_01',
            question: 'What challenges did you face in your career?',
            placeholder: 'One challenge I overcame was...',
            suggestions: [
              'Difficult situations or setbacks',
              'How you persevered',
              'What you learned',
            ],
          },
        ],
      },
      {
        id: 'section_004_04',
        title: 'Reflections',
        description: 'Looking back on your career',
        order: 4,
        prompts: [
          {
            id: 'prompt_004_04_01',
            question: 'What do you reflect on about your career?',
            placeholder: 'Looking back, I am most proud of...',
            suggestions: [
              'What you\'re most proud of',
              'What you would do differently',
              'Advice for others in your field',
            ],
          },
        ],
      },
    ],
  },

  // 5. Gratitude Letter
  {
    id: 'template_005',
    name: 'Gratitude Letter',
    description: 'Express thanks and appreciation to someone special',
    category: TemplateCategory.GRATITUDE,
    colorScheme: colorSchemes[0], // Ocean
    estimatedTime: 25,
    isPremium: false,
    image: templateImages.gratitude,
    sections: [
      {
        id: 'section_005_01',
        title: 'Thank You',
        description: 'Express your gratitude',
        order: 1,
        prompts: [
          {
            id: 'prompt_005_01_01',
            question: 'Who are you grateful for and why?',
            placeholder: 'I want to thank you for...',
            suggestions: [
              'What they did for you',
              'How they impacted your life',
              'Specific moments you\'re grateful for',
            ],
          },
        ],
      },
      {
        id: 'section_005_02',
        title: 'Favorite Memories',
        description: 'Special moments together',
        order: 2,
        prompts: [
          {
            id: 'prompt_005_02_01',
            question: 'What are your favorite memories with this person?',
            placeholder: 'I will always cherish the time when...',
            suggestions: [
              'Moments that made you laugh',
              'Times they supported you',
              'Adventures you shared',
            ],
          },
        ],
      },
      {
        id: 'section_005_03',
        title: 'Impact on My Life',
        description: 'How they changed you',
        order: 3,
        prompts: [
          {
            id: 'prompt_005_03_01',
            question: 'How has this person impacted your life?',
            placeholder: 'Because of you, I...',
            suggestions: [
              'What did you learn from them?',
              'How are you different because of them?',
              'What doors did they open for you?',
            ],
          },
        ],
      },
      {
        id: 'section_005_04',
        title: 'Final Thoughts',
        description: 'Closing with love',
        order: 4,
        prompts: [
          {
            id: 'prompt_005_04_01',
            question: 'What final thoughts do you want to share?',
            placeholder: 'I want you to know that...',
            suggestions: [
              'Your appreciation',
              'Your love',
              'How much they mean to you',
            ],
          },
        ],
      },
    ],
  },

  // 6. Advice for the Future
  {
    id: 'template_006',
    name: 'Advice for the Future',
    description: 'Share wisdom and guidance for loved ones',
    category: TemplateCategory.ADVICE,
    colorScheme: colorSchemes[2], // Forest
    estimatedTime: 35,
    isPremium: false,
    image: templateImages.advice_future,
    sections: [
      {
        id: 'section_006_01',
        title: 'Life Lessons',
        description: 'What you\'ve learned',
        order: 1,
        prompts: [
          {
            id: 'prompt_006_01_01',
            question: 'What are the most important life lessons you want to share?',
            placeholder: 'The most important thing I\'ve learned is...',
            suggestions: [
              'About happiness and fulfillment',
              'About facing challenges',
              'About what truly matters',
            ],
          },
        ],
      },
      {
        id: 'section_006_02',
        title: 'Relationship Advice',
        description: 'About love and connection',
        order: 2,
        prompts: [
          {
            id: 'prompt_006_02_01',
            question: 'What advice do you have about relationships?',
            placeholder: 'When it comes to relationships, remember...',
            suggestions: [
              'About love and partnership',
              'About family and friendships',
              'About forgiveness and connection',
            ],
          },
        ],
      },
      {
        id: 'section_006_03',
        title: 'Career & Purpose',
        description: 'Finding your path',
        order: 3,
        prompts: [
          {
            id: 'prompt_006_03_01',
            question: 'What guidance do you have about work and purpose?',
            placeholder: 'Find work that...',
            suggestions: [
              'Following your passion vs. practical choices',
              'Finding meaning in what you do',
              'Work-life balance',
            ],
          },
        ],
      },
      {
        id: 'section_006_04',
        title: 'Final Wisdom',
        description: 'Your parting words',
        order: 4,
        prompts: [
          {
            id: 'prompt_006_04_01',
            question: 'What final piece of wisdom do you want to leave?',
            placeholder: 'Above all else, remember...',
            suggestions: [
              'The one thing you want them to never forget',
              'Your hopes for their future',
              'The legacy you hope to leave',
            ],
          },
        ],
      },
    ],
  },

  // 7. Blank Canvas
  {
    id: 'template_007',
    name: 'Blank Canvas',
    description: 'Start from scratch and create your own unique story',
    category: TemplateCategory.CUSTOM,
    colorScheme: colorSchemes[0], // Ocean (default)
    estimatedTime: 30,
    isPremium: false,
    image: templateImages.blank_canvas,
    sections: [
      {
        id: 'section_007_01',
        title: 'Your Story',
        description: 'Write freely',
        order: 1,
        prompts: [
          {
            id: 'prompt_007_01_01',
            question: 'What story do you want to tell?',
            placeholder: 'Start writing your story here...',
            suggestions: [
              'There are no rules - write what matters to you',
              'Start wherever feels right',
              'Let your thoughts flow naturally',
            ],
          },
        ],
      },
    ],
  },
];

// ============================================
// SERVICE FUNCTIONS
// ============================================

/**
 * Get all available templates
 */
export const getTemplates = async (): Promise<Template[]> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300));
  return templates;
};

/**
 * Get a single template by ID
 */
export const getTemplateById = async (id: string): Promise<Template | undefined> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 200));
  return templates.find(template => template.id === id);
};

/**
 * Get templates by category
 */
export const getTemplatesByCategory = async (
  category: TemplateCategory
): Promise<Template[]> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300));
  return templates.filter(template => template.category === category);
};

/**
 * Get free (non-premium) templates
 */
export const getFreeTemplates = async (): Promise<Template[]> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300));
  return templates.filter(template => !template.isPremium);
};

/**
 * Get premium templates
 */
export const getPremiumTemplates = async (): Promise<Template[]> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300));
  return templates.filter(template => template.isPremium);
};
