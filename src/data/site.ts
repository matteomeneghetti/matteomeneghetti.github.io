import resume from '../../resume.json';

/**
 * ============================================================================
 * EDITABLE SITE CONTENT & CONFIGURATION
 * ============================================================================
 * Change headlines, bios, Hero 3D descriptions, chapter tech stacks, and /hire
 * text here without touching any layout or canvas animation code.
 *
 * Career roles, publications, skills, education, and contact info come from
 * `resume.json` in the project root.
 */

export type HeroDomainId = 'deeptech' | 'robotics' | 'software' | 'embedded';

export interface HeroDomainConfig {
  id: HeroDomainId;
  tabLabel: string;
  tag: string;
  stack: string;
  description: string;
  /** Default camera orientation (radians) when switching to this tab. */
  defaultPitch: number;
  defaultYaw: number;
  /** Anchor target when Hero jump links are enabled. */
  jumpHref: string;
  jumpLabel: string;
}

export const SITE = {
  title: resume.basics.name,
  description: resume.basics.summary,
  email: resume.basics.email,
  nav: [
    { href: '/projects', label: 'Projects' },
    { href: '/notes', label: 'Notes' },
    { href: '/cv', label: 'CV' },
    { href: '/hire', label: 'Hire' },
  ],
  /**
   * Freelance / advisory availability.
   * Flip `available` to false when booked to hide the homepage CTA and show
   * a booked note on /hire.
   */
  hire: {
    available: true,
    ctaLabel: 'Discuss a project',
    emailSubject: 'Nice to meet you',
  },
} as const;

export const HERO = {
  greeting: '',
  headline: 'Firmware, control systems and real hardware.',
  /** Intro copy shown under the hero headline. */
  intro:
    'I take embedded systems from bench prototypes to shipped products across deeptech, industrial automation and robotics.',
  /**
   * Set to `false` to hide the "See <Company> ↓" jump links under the Hero 3D stage.
   */
  showJumpLinks: false,
  domains: [
    {
      id: 'deeptech',
      tabLabel: 'Biotech',
      tag: 'STIRRED-TANK BIOREACTOR',
      stack: 'Control Systems · Sensor integration · HMI',
      description:
        'Developing the Piccolo bioreactor at Arsenale Bioyards, combining inline real-time sensing, closed-loop control and fleet telemetry.',
      defaultPitch: 0.27,
      defaultYaw: 0.52,
      jumpHref: '#chapter-arsenale',
      jumpLabel: 'See Arsenale Bioyards ↓',
    },
    {
      id: 'robotics',
      tabLabel: 'Robotics',
      tag: 'ROBOTIC MANIPULATOR',
      stack: 'Kinematics · System Dynamics · Impedance/Admittance Control',
      description:
        'Built real-time embedded control systems, multi-axis actuator platforms and force-controlled exoskeletons at ALTAIR Robotics Lab.',
      defaultPitch: 0.22,
      defaultYaw: 0.46,
      jumpHref: '#chapter-altair',
      jumpLabel: 'See ALTAIR Robotics Lab ↓',
    },
    {
      id: 'software',
      tabLabel: 'Software',
      tag: 'FIELDBUS · SCADA',
      stack: 'ETHERNET · CAN · Modbus · MQTT',
      description:
        'Connecting industrial factory floor equipment over deterministic fieldbuses to live SCADA/HMI control rooms.',
      defaultPitch: 0.28,
      defaultYaw: -0.38,
      jumpHref: '#chapter-exor',
      jumpLabel: 'See Exor International ↓',
    },
    {
      id: 'embedded',
      tabLabel: 'Embedded',
      tag: 'Edge Computing',
      stack: 'Zephyr RTOS · SPI · I2C · UART · SWD',
      description:
        'Bringing up custom embedded hardware from first power-on to shipped product.',
      defaultPitch: 0.44,
      defaultYaw: -0.46,
      jumpHref: '#experience',
      jumpLabel: 'See Experience ↓',
    },
  ] satisfies HeroDomainConfig[],
};

/**
 * Extra metadata per company shown on the homepage Experience timeline.
 * Keys must match `work[].name` in `resume.json`.
 */
export const CHAPTER_META: Record<
  string,
  { id: string; stack: string; demo?: 'piccolo' | 'exor' | 'forcecast' }
> = {
  'Arsenale Bioyards': {
    id: 'chapter-arsenale',
    stack: 'RTOS · Fieldbuses · Sensors & Actuators · Product roadmap',
    demo: 'piccolo',
  },
  'Exor International': {
    id: 'chapter-exor',
    stack: 'PLC · SCADA · Edge HMI',
    demo: 'exor',
  },
  'ALTAIR Robotics Laboratory': {
    id: 'chapter-altair',
    stack: 'Closed-Loop Control · System Modeling · Machine Learning',
    demo: 'forcecast',
  },
};

export const CONTACT = {
  eyebrow: 'Contact',
  headline: 'Get in touch',
  body: 'Currently open to selective advisory and embedded architecture work. Happy to talk through hard firmware or control problems.',
  locationNote: `${resume.basics.location.city}, Italy (CET) · Remote or relocation`,
};

export const HIRE = {
  eyebrow: 'Advisory & Development',
  headline: 'Embedded & control engineering',
  lead: 'I work with hardware startups and research labs on firmware architecture, closed-loop control, and shipping reliable machines.',
  bookedNote: 'Currently booked on active builds, though happy to hear about upcoming projects.',
  capabilities: [
    {
      index: '01',
      area: 'System Architecture & Bring-Up',
      text: 'Bringing new hardware to life from early prototypes—embedded RTOS design (Zephyr, C/C++), sensor pipelines, actuator control loops, and cross-discipline ME/EE/software alignment.',
    },
    {
      index: '02',
      area: 'Industrial Protocols & SCADA / HMI',
      text: 'Connecting field hardware cleanly to operators and the cloud—deterministic PROFINET, CAN, Modbus RTU, NMEA2000, MQTT telemetry, operator interfaces, and Python data tooling.',
    },
    {
      index: '03',
      area: 'Prototype to Shippable Product',
      text: 'Turning working bench setups into reliable, maintainable products: roadmap scoping, architecture hardening, testing, and clean technical handover to your engineering team.',
    },
  ],
  whoIWorkWith: [
    { lead: 'Hardware startups', text: 'moving from bench prototypes to a first production release.' },
    { lead: 'Research labs', text: 'needing reliable embedded control and data acquisition systems.' },
  ],
};
