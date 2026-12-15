import { useState } from 'react';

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

  return (
    <>
      <section aria-labelledby="needHelpTitle" className="need-help-section">
        <h2 className="d2-heading need-help-heading" id="needHelpTitle">
          <span>Get In Touch?</span>
        </h2>
        <p className="need-help-subheading">We are here to help with your ride, booking or payment.</p>

        <div className="need-help-cards">
          <a className="need-help-card" href="tel:+918889633535">
            <div className="need-help-icon">
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.78.62 2.63a2 2 0 0 1-.45 2.11L8 9.73a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.85.29 1.73.5 2.63.62A2 2 0 0 1 22 16.92Z" />
              </svg>
            </div>
            <strong>Call Us</strong>
            <small>+91 88896 33535</small>
            <b>Call Now</b>
          </a>

          <a className="need-help-card" href="https://wa.me/918889633535" rel="noopener noreferrer">
            <div className="need-help-icon">
              <svg aria-hidden="true" className="need-help-whatsapp-svg" viewBox="0 0 16 16">
                <path d="M13.6 2.3A7.9 7.9 0 0 0 8 0C3.6 0 0 3.6 0 8c0 1.4.4 2.7 1 3.9L0 16l4.2-1.1c1.2.7 2.5 1 3.8 1 4.4 0 8-3.6 8-8 0-2.1-.8-4.1-2.4-5.6ZM8 14.6c-1.2 0-2.4-.3-3.4-.9l-.2-.1-2.5.7.7-2.4-.1-.2C1.8 10.6 1.4 9.3 1.4 8 1.4 4.4 4.4 1.4 8 1.4s6.6 3 6.6 6.6-3 6.6-6.6 6.6Zm3.6-4.9c-.2-.1-1.2-.6-1.4-.7-.2-.1-.3-.1-.4.1-.1.2-.5.7-.6.8-.1.1-.2.2-.4.1-.2-.1-.8-.3-1.5-1-.6-.5-1-1.2-1.1-1.4-.1-.2 0-.3.1-.4l.3-.4c.1-.1.1-.2.2-.3.1-.1 0-.2 0-.3 0-.1-.4-1-.6-1.4-.2-.4-.3-.3-.4-.3h-.3c-.1 0-.3 0-.5.2-.2.2-.7.7-.7 1.7s.7 1.9.8 2c.1.1 1.4 2.2 3.5 3.1.5.2.9.4 1.2.5.5.2.9.2 1.2.1.4-.1 1.2-.5 1.4-.9.2-.4.2-.8.1-.9-.1-.1-.2-.1-.4-.2Z" />
              </svg>
            </div>
            <strong>WhatsApp</strong>
            <small>+91 88896 33535</small>
            <b>Message Us</b>
          </a>

          <a
            className="need-help-card"
            href="https://www.google.com/maps/search/?api=1&query=22.741583,75.900139"
            rel="noopener noreferrer"
            target="_blank"
          >
            <div className="need-help-icon">
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M12 21s7-6.1 7-12A7 7 0 0 0 5 9c0 5.9 7 12 7 12Z" />
                <circle cx="12" cy="9" r="2.4" />
              </svg>
            </div>
            <strong>Address</strong>
            <small>101 H.S Tower MR9 Indore</small>
            <b>View Location</b>
          </a>

          <a className="need-help-card" href="mailto:d2cabs@gmail.com">
            <div className="need-help-icon">
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <rect height="14" rx="2" width="18" x="3" y="5" />
                <path d="m4 7 8 6 8-6" />
              </svg>
            </div>
            <strong>Email Us</strong>
            <small>d2cabs@gmail.com</small>
            <b>Email Now</b>
          </a>
        </div>
      </section>

      <section aria-labelledby="askQuestionTitle" className="ask-question-section still-question-section">
        <div className="ask-question-card">
          <h2 className="d2-heading ask-question-heading" id="askQuestionTitle">
            <span>Still have a question?</span>
          </h2>
          <p className="ask-question-text">Ask us anything about your ride, booking or payment.</p>
          <form id="askQuestionForm" onSubmit={handleSubmit}>
            <input
              aria-label="Your name"
              autoComplete="name"
              className="ask-question-input ask-question-field"
              id="askQuestionName"
              placeholder="Your name"
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <input
              aria-label="Mobile number"
              autoComplete="tel"
              className="ask-question-input ask-question-field"
              id="askQuestionPhone"
              inputMode="tel"
              pattern="[0-9 +()-]{10,}"
              placeholder="Mobile number"
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <input
              aria-label="Email address"
              autoComplete="email"
              className="ask-question-input ask-question-field"
              id="askQuestionEmail"
              placeholder="Email address (optional)"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <textarea
              aria-label="Your question"
              className="ask-question-input"
              id="askQuestionInput"
              placeholder="Type your question here..."
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <button className="ask-question-submit" type="submit">
              Send
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
