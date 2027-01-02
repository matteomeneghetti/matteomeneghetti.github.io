import resume from '../../resume.json';

/**
 * ============================================================================
 * EDITABLE SITE CONTENT & CONFIGURATION
 * ============================================================================
 * Update homepage copy, stack domains, avatar photo, and timezone/location
 * metadata here without touching layout markup.
 *
 * Detailed CV roles, publications, skills, education, and links come from
 * `resume.json` in the project root.
 */

export type StackIconName =
  | 'code'
  | 'microchip'
  | 'cable'
  | 'radio'
  | 'activity'
  | 'network';

export interface StackItem {
  name: string;
  items: string;
  icon: StackIconName;
}

export const SITE = {
  title: resume.basics.name,
  description: resume.basics.summary,
  email: resume.basics.email,
  emailSubject: 'Nice to meet you',
  /**
   * Drop a square portrait in `public/` (e.g. `public/avatar.jpg`) and set
   * `avatar: '/avatar.jpg'` to replace the placeholder circle.
   */
  avatar: '' as string,
  timezone: 'Europe/Rome',
  locationLabel: 'TRIESTE, ITALY',
  coordinates: '45.6495 ° N, 13.7768 ° E',
} as const;

export const HERO = {
  name: resume.basics.name,
  subtitle: 'Embedded engineer building the hardware side of a better future',
  primaryCta: 'Contact me',
  secondaryCta: 'Copy email',
  copiedToast: 'Email copied to clipboard',
} as const;

export const ABOUT_PARAGRAPHS = [
  'I care about product and system design. Most of my time goes into real-time firmware, control systems, and bringing custom hardware from an early bench prototype to something reliable, ready to be deployed.',

  'Today I lead a cross-functional engineering team at <a href="https://arsenale.bio" target="_blank" rel="noopener noreferrer">Arsenale Bioyards</a>, working across mechanical, electrical, and software to ship the Piccolo bioreactor platform while staying hands-on with the architecture.',
  'Before that, I worked on industrial fieldbus protocols and robotic systems in a research lab environment.',
  'When not on the bench, you\'ll find me skiing and just enjoying my time in the mountains.',
] as const;

export const STACK_ITEMS: StackItem[] = [
  {
    name: 'Software Development',
    items: 'C/C++, Rust, Python, Go',
    icon: 'code',
  },
  {
    name: 'Embedded & RTOS',
    items: 'Zephyr RTOS, Bare-metal, Drivers',
    icon: 'microchip',
  },
  {
    name: 'Fieldbuses',
    items: 'RS485, CAN, Industrial Ethernet',
    icon: 'cable',
  },
  {
    name: 'Connectivity',
    items: 'MQTT, BLE, SPI, I²C, UART',
    icon: 'radio',
  },
  {
    name: 'Robotics',
    items: 'Control, Kinematics, Dynamics, Modeling',
    icon: 'activity',
  },
  {
    name: 'Industrial & Edge',
    items: 'PLC, SCADA, IEC 61131, Telemetry',
    icon: 'network',
  },
];
