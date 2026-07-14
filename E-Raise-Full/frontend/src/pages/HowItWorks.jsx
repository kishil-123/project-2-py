import { Link } from 'react-router-dom';
import './HowItWorks.css';

const steps = [
  {
    title: 'Create your campaign',
    detail:
      'Fill in your campaign title, category, fundraising goal, and duration. We verify all campaigns before publishing to ensure trust and transparency.',
  },
  {
    title: 'Get verified',
    detail:
      'Our team reviews your campaign within 24 hours. We may ask for supporting documents — a photo, a letter, or a project plan — to confirm the cause is legitimate.',
  },
  {
    title: 'Share your page',
    detail:
      'Once live, your campaign gets a unique link. Share it on social media, WhatsApp, or email. The more people see it, the faster you reach your goal.',
  },
  {
    title: 'Receive donations',
    detail:
      'Donors can give any amount, with or without a message. Every donation is recorded publicly on your campaign page. No hidden fees.',
  },
  {
    title: 'Post updates',
    detail:
      'Keep donors in the loop with regular updates. Campaigns with updates raise 3× more on average. Transparency builds trust.',
  },
  {
    title: 'Hit your goal & close out',
    detail:
      "Once your goal is reached, funds are released. You'll publish a final expense report on E-Raise so every donor can see exactly where their money went.",
  },
];

const faqs = [
  { q: 'Is there a fee to use E-Raise?', a: 'Individual accounts are always free. Organizations pay a simple annual or semi-annual subscription — no hidden fees or percentage cuts on donations.' },
  { q: 'How long does verification take?', a: 'We aim to review all campaigns within 24 hours on weekdays. You\'ll receive an email once your campaign is live.' },
  { q: 'Can I edit my campaign after publishing?', a: 'Yes. You can update the description, add images, and post updates at any time. The goal and category cannot be changed after the first donation.' },
  { q: 'What if I don\'t reach my goal?', a: 'You keep all funds raised. Donors are informed that the campaign did not fully fund, and the expense report process still applies.' },
  { q: 'How are funds protected from fraud?', a: 'All campaigns are manually verified. Donors can report suspicious activity, and we investigate all reports within 48 hours.' },
];

export default function HowItWorks() {
  return (
    <main className="hiw-page">
      <div className="container">
        {/* Header */}
        <div className="hiw-header fade-up">
          <p className="section-eyebrow">Transparent by design</p>
          <h1 className="section-title">How E-Raise works</h1>
          <p className="hiw-sub">
            Six straightforward steps from idea to impact — and every rupee publicly accounted for.
          </p>
        </div>

        {/* Steps */}
        <div className="hiw-steps">
          {steps.map((step, i) => (
            <div key={i} className="hiw-step">
              <div className="hiw-step-num">{i + 1}</div>
              <div>
                <h3 className="hiw-step-title">{step.title}</h3>
                <p className="hiw-step-detail">{step.detail}</p>
              </div>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div className="faq-section">
          <p className="section-eyebrow">Common questions</p>
          <h2 className="section-title">FAQ</h2>
          <div className="faq-list">
            {faqs.map((item, i) => (
              <details key={i} className="faq-item">
                <summary className="faq-q">{item.q}</summary>
                <p className="faq-a">{item.a}</p>
              </details>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="hiw-cta fade-up">
          <h2 className="section-title">Ready to make a difference?</h2>
          <div className="hiw-cta-actions">
            <Link to="/start-campaign" className="btn btn-primary btn-lg">Start a Campaign</Link>
            <Link to="/campaigns"      className="btn btn-outline btn-lg">Support a Cause</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
