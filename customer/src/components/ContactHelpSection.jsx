import { useState } from 'react';
import Icon from './Icon';

export default function ContactHelpSection() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [question, setQuestion] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const n = name.trim();
    const p = phone.trim();
    const em = email.trim();
    const q = question.trim();
    if (!n || !p || !q) return;
    const msg = `*New Customer Question*\n\nName: ${n}\nMobile: ${p}${em ? `\nEmail: ${em}` : ''}\nQuestion: ${q}`;
    window.location.href = `https://wa.me/918889633535?text=${encodeURIComponent(msg)}`;
  }

  const cards = [
    {
      href: 'tel:+918889633535',
      icon: 'call',
      title: '24×7 Dispatch Phone',
      val: '+91 88896 33535',
      cta: 'Call Now',
    },
    {
      href: 'https://wa.me/918889633535',
      external: true,
      icon: 'chat',
      title: 'WhatsApp Support',
      val: '+91 88896 33535',
      cta: 'Message Us',
    },
    {
      href: 'https://www.google.com/maps/search/?api=1&query=22.741583,75.900139',
      external: true,
      icon: 'location_on',
      title: 'Indore Office',
      val: '101 H.S Tower MR9 Indore',
      cta: 'View Location',
    },
    {
      href: 'mailto:d2cabs@gmail.com',
      icon: 'mail',
      title: 'Support Email',
      val: 'd2cabs@gmail.com',
      cta: 'Email Now',
    },
  ];

  return (
    <section aria-labelledby="needHelpTitle" className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-12 space-y-10">
      <div className="space-y-1">
        <span className="text-label-sm uppercase tracking-wider text-on-taxi-amber-soft dark:text-taxi-amber font-bold">
          24×7 INDORE SUPPORT
        </span>
        <h2 id="needHelpTitle" className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Get In Touch
        </h2>
        <p className="text-body-md text-light-muted dark:text-dark-muted">
          We are here to help with your ride, booking, or payment.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((card) => (
          <a
            key={card.title}
            href={card.href}
            target={card.external ? '_blank' : undefined}
            rel={card.external ? 'noopener noreferrer' : undefined}
            className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border hover:border-taxi-amber p-5 space-y-2.5 shadow-sm transition-colors flex flex-col justify-between"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-md bg-taxi-amber-soft text-on-taxi-amber-soft flex items-center justify-center">
                <Icon name={card.icon} className="text-[20px]" />
              </div>
              <div className="text-label-sm uppercase tracking-wider text-light-muted dark:text-dark-muted">
                {card.title}
              </div>
              <div className="font-headline font-semibold text-body-lg text-light-on-surface dark:text-dark-on-surface tabular-nums break-words">
                {card.val}
              </div>
            </div>
            <div className="text-label-md text-on-taxi-amber-soft dark:text-taxi-amber font-semibold inline-flex items-center gap-1 pt-1">
              <span>{card.cta}</span>
              <Icon name="arrow_forward" className="text-[15px]" />
            </div>
          </a>
        ))}
      </div>

      <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 sm:p-8 shadow-sm max-w-3xl space-y-4">
        <div>
          <h3 id="askQuestionTitle" className="font-headline text-headline-sm">
            Still have a question?
          </h3>
          <p className="text-body-sm text-light-muted dark:text-dark-muted">
            Send your query directly to our WhatsApp support desk for a quick reply.
          </p>
        </div>

        <form id="askQuestionForm" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="askQuestionName" className="block text-label-md mb-1">
                Your Name
              </label>
              <input
                aria-label="Your name"
                autoComplete="name"
                id="askQuestionName"
                placeholder="Your name"
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-11 px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md focus:outline-none focus:ring-2 focus:ring-taxi-amber"
              />
            </div>
            <div>
              <label htmlFor="askQuestionPhone" className="block text-label-md mb-1">
                Mobile Number
              </label>
              <input
                aria-label="Mobile number"
                autoComplete="tel"
                id="askQuestionPhone"
                inputMode="tel"
                pattern="[0-9 +\(\)\-]{10,}"
                placeholder="Mobile number"
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-11 px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md tabular-nums focus:outline-none focus:ring-2 focus:ring-taxi-amber"
              />
            </div>
          </div>

          <div>
            <label htmlFor="askQuestionEmail" className="block text-label-md mb-1">
              Email Address (optional)
            </label>
            <input
              aria-label="Email address"
              autoComplete="email"
              id="askQuestionEmail"
              placeholder="Email address (optional)"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md focus:outline-none focus:ring-2 focus:ring-taxi-amber"
            />
          </div>

          <div>
            <label htmlFor="askQuestionText" className="block text-label-md mb-1">
              Your Question
            </label>
            <textarea
              aria-label="Your question"
              id="askQuestionText"
              placeholder="Write your question about a ride, booking or payment..."
              required
              rows={4}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full p-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md focus:outline-none focus:ring-2 focus:ring-taxi-amber"
            />
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto px-6 h-11 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Icon name="chat" className="text-[18px]" />
            <span>Send on WhatsApp</span>
          </button>
        </form>
      </div>
    </section>
  );
}
