// The one source for the Privacy Policy and Terms of Use. The in-app
// screens (app/privacy.tsx, app/terms.tsx) render it, and
// lib/buildLegalPages.mjs writes the standalone /privacy, /privacy-policy
// and /terms pages from it after the web export, so they can't drift.
// Plain data only: no React Native imports (Node reads this file directly).

export type Bullet = string | { label: string; text: string };
export type Block =
  | { p: string; label?: string }
  | { bullets: Bullet[] };
export type LegalDoc = {
  title: string;
  updated: string;
  intro: string;
  sections: { title: string; blocks: Block[] }[];
};

export const LEGAL_FOOTER = 'Built by Rob Fiasco · Chadakoin Digital · Jamestown, NY';

export const PRIVACY: LegalDoc = {
  title: 'Privacy Policy',
  updated: 'December 26, 2026',
  intro: 'I built Chadakoin Now. This explains what information the app and its website handle, and why.',
  sections: [
    {
      title: 'Privacy at a glance',
      blocks: [{ bullets: [
        "No accounts. You don't sign up, log in or create a profile.",
        "The app doesn't ask for your location, contacts, photos or microphone.",
        'No ad networks, no targeted ads and no tracking you across other apps or websites.',
        'The website (now.chadakoindigital.com) counts visits with privacy-friendly, cookieless analytics.',
        'For the iPhone app, Apple gives me overall statistics like downloads and how often the app is used. I see totals, not who you are.',
        "I don't sell or rent information about you.",
      ] }],
    },
    {
      title: 'Information collected',
      blocks: [
        { label: 'What you choose to send.', p: 'If you use the feedback or business inquiry form, I receive your message and, if you add it, your email address. The app version and platform (for example, iOS) are attached so I can track down bugs.' },
        { label: 'Technical request data.', p: 'Like any website or app, requests to my servers include basic metadata such as IP address, device or browser type and time. My hosting provider logs this, and the feedback form uses your IP address briefly to limit how many messages can be sent.' },
        { label: 'Website analytics.', p: 'On the website only, Vercel Web Analytics and Cloudflare Web Analytics record page views and general information like browser, device type, country and the page that referred you. Neither uses cookies or builds a profile of you across sites.' },
        { label: 'iPhone app analytics.', p: "Apple's App Store Connect shows me statistics about the iPhone app, such as downloads, how often it's opened and crash reports. Usage and crash figures come only from people who chose to share analytics with app developers in their iPhone settings. Apple provides these as totals; they don't identify you, and the app itself doesn't add any analytics." },
        { label: 'Radio.', p: 'When you press play on CDIR, the app connects to my radio server (radio.chadakoindigital.com). Like any streaming server, it logs the connection (IP address, time) to count listeners. Stopping playback ends the connection.' },
      ],
    },
    {
      title: 'How information is used',
      blocks: [{ bullets: [
        "Feedback and inquiries: to read and reply to you. I won't add you to a mailing list.",
        'Request data: to run the service, prevent abuse and fix problems.',
        'Website and App Store statistics: to see how many people use the app and which parts are useful.',
      ] }],
    },
    {
      title: 'Third-party service providers',
      blocks: [{ bullets: [
        "Vercel hosts the app's server and the website, and provides Web Analytics on the website.",
        'Cloudflare provides Web Analytics on the website.',
        'Apple distributes the iPhone app and provides App Store statistics through App Store Connect.',
        "Resend delivers feedback and inquiry messages to my email. Messages aren't stored in a database by the app.",
        "Apple Weather provides the forecast through my server. The app asks for Jamestown's forecast, not yours, and never sends your location.",
        'News, events, sports and business information come from public sources (for example jamestownny.gov, jamestownnybpu.gov, wrfalp.com and wgrz.com). Most requests go through my server, so those sources see my server rather than you. Images, and some scores (ESPN), load directly from the source, which sees your IP address the way any website would.',
        'Tapping "Directions" opens your maps app with the destination address. What happens there is between you and that app.',
      ] }],
    },
    {
      title: 'Local device preferences',
      blocks: [{ p: "Some settings are saved on your device so the app remembers them: your color theme, whether you've seen the walkthrough, reminder choices and similar preferences. They stay on your device and aren't sent to me. Deleting the app, or clearing site data on the web, removes them." }],
    },
    {
      title: 'Advertising and sponsorships',
      blocks: [{ p: "Some spots in the app are sponsored by local businesses. They're placed by hand, clearly labeled, and shown the same way to everyone. Sponsors receive no information about you. Editor's Picks are my own recommendations and are never for sale." }],
    },
    {
      title: 'Platform permissions',
      blocks: [
        { label: 'Notifications.', p: "The iPhone app asks for notification permission only if you turn on recycling or parking reminders. They're scheduled on your device; no push service or account is involved." },
        { p: "The app doesn't ask for your location, contacts, photos, camera or microphone." },
      ],
    },
    {
      title: "Children's privacy",
      blocks: [{ p: "The app is for general audiences. I don't knowingly collect information from children under 13." }],
    },
    {
      title: 'Changes to this policy',
      blocks: [{ p: "If what the app collects changes, I'll update this policy and the date at the top before the change ships." }],
    },
    {
      title: 'Contact information',
      blocks: [{ p: 'Questions? Email rob@chadakoindigital.com or use Send feedback in Settings.' }],
    },
  ],
};

export const TERMS: LegalDoc = {
  title: 'Terms of Use',
  updated: 'December 26, 2026',
  intro: 'Thanks for using Chadakoin Now. By using the app or its website, you agree to these terms.',
  sections: [
    {
      title: 'Who made this',
      blocks: [{ p: "I'm Rob Fiasco. I built Chadakoin Now under the name Chadakoin Digital, based in Jamestown, NY." }],
    },
    {
      title: 'What the app does',
      blocks: [{ p: "Chadakoin Now is a free local information app for Jamestown, NY, on iPhone and the web: weather, news, sports, events, places to visit, recycling, parking and city services, plus CDIR, a living archive of recorded music from Jamestown and the surrounding area. Content comes from public feeds and websites, public APIs, and things I've added myself." }],
    },
    {
      title: 'Accuracy',
      blocks: [
        { p: "A lot of what's in the app comes from outside sources I don't control. I try to keep things current, but:" },
        { bullets: [
          { label: 'Events', text: 'can change or get cancelled. Check with the venue before you go.' },
          { label: 'Business hours and addresses', text: 'can change. Call ahead if it matters.' },
          { label: 'News', text: "comes from third-party publishers. I link to their stories but don't verify them." },
          { label: 'City services info', text: "comes from the City of Jamestown and the BPU. If there's a conflict, their information is the official version." },
        ] },
        { p: "Don't make important decisions based solely on what you see here. If hours, prices, or dates matter, verify them directly." },
      ],
    },
    {
      title: 'Listings and sponsorships',
      blocks: [
        { p: 'The app lists local businesses and shows a few spots local businesses can sponsor. Two things to know:' },
        { label: "Editor's Picks.", p: "These are places I've personally visited and think are worth recommending. They reflect my own experience — not paid endorsement. If I haven't been there or didn't like it, it's not listed." },
        { label: 'Paid placements.', p: 'Some businesses pay for visibility: Founding Featured and Featured placement in Visit, the Home "Presented by" spot, Events Featured, Extended Profiles, Business Stories and the Sports team spot. Paid placements are always clearly labeled. Paying doesn\'t make something an Editor\'s Pick, and Editor\'s Picks are never for sale. Prices for most placements are on the rate card in the app.' },
        { p: 'Own a business and want a correction or removal? Email rob@chadakoindigital.com.' },
      ],
    },
    {
      title: "What this app isn't",
      blocks: [
        { p: "Chadakoin Now is an information app. It's not:" },
        { bullets: [
          'A booking, reservation, or ticketing service',
          'An emergency service or authoritative source for civic information',
          'A review platform or comparison tool',
          'A substitute for contacting a business directly',
        ] },
      ],
    },
    {
      title: 'Your use',
      blocks: [
        { p: "Use the app however you want, for any lawful purpose. Please don't:" },
        { bullets: [
          "Scrape or repurpose the app's content to build a competing service",
          'Use the app in any way that breaks the law',
        ] },
      ],
    },
    {
      title: 'Ownership',
      blocks: [{ p: "The app's design, code, editorial content, and the Chadakoin Now name belong to me. Business names, logos, and third-party content belong to their respective owners." }],
    },
    {
      title: 'No warranty',
      blocks: [{ p: "The app is provided as-is. I can't promise it will always work perfectly or that every piece of information is accurate. To the extent the law allows, I'm not liable for damages that come from using the app or relying on its content." }],
    },
    {
      title: 'If these change',
      blocks: [{ p: "I may update these terms from time to time. I'll update the date at the top when I do. Continued use means you're good with the changes." }],
    },
    {
      title: 'Questions',
      blocks: [{ p: 'rob@chadakoindigital.com' }],
    },
  ],
};
