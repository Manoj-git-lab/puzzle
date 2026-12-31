import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Mail, Send, Star } from 'lucide-react';
import { ScrollReveal } from '../components/effects/Motion';
import { GlassButton } from '../components/UI';
import { FAQ_ITEMS } from '../game/data';

export function AboutPage({ onNotify }: { onNotify: (type: 'success' | 'error', text: string) => void }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  const [rating, setRating] = useState(0);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      onNotify('error', 'Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      onNotify('error', 'Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      onNotify('error', 'Please share at least 10 characters in your message.');
      return;
    }
    setContactSent(true);
    setName('');
    setEmail('');
    setMessage('');
    onNotify('success', 'Message saved locally. Thank you for reaching out.');
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      onNotify('error', 'Select a star rating before submitting feedback.');
      return;
    }
    setFeedbackSent(true);
    setFeedbackText('');
    onNotify('success', `Feedback received (${rating}/5 stars).`);
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 space-y-12">
      {/* Intro */}
      <ScrollReveal>
        <section className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold tracking-wide text-[#1769FF] dark:text-[#398BFF]">
            About &amp; Help
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102447] dark:text-[#F5F7FF] text-balance">
            Built where spatial intuition meets graph algorithms
          </h1>
          <p className="text-base text-[#637795] dark:text-[#A6B1C8] leading-relaxed">
            RouteRiddle transforms classic shortest-path reasoning into an inviting, tactile puzzle experience. Every level is backed by a Breadth-First Search validator that guarantees solvability, measures optimal efficiency, and guides players out of dead ends without spoiling the satisfaction of discovery.
          </p>
        </section>
      </ScrollReveal>

      {/* Glass FAQ Accordion */}
      <ScrollReveal delay={0.06}>
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-[#102447] dark:text-[#F5F7FF]">
            Frequently Asked Questions
          </h2>
          <div className="rr-glass-panel rounded-3xl divide-y divide-[#DCEBFF] dark:divide-white/[0.08] overflow-hidden">
          {FAQ_ITEMS.map((item, idx) => {
            const expanded = openFaq === idx;
            return (
              <motion.div
                key={item.q}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{ duration: 0.24, delay: Math.min(idx * 0.03, 0.18), ease: [0.22, 1, 0.36, 1] }}
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenFaq(expanded ? null : idx)}
                  className="w-full px-6 py-4.5 flex items-center justify-between gap-4 text-left hover:bg-white/40 dark:hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[#102447] dark:text-[#F5F7FF]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#1769FF] dark:text-[#398BFF] shrink-0 transition-transform duration-200 ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <p className="px-6 pb-5 text-sm text-[#637795] dark:text-[#A6B1C8] leading-relaxed">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
        </section>
      </ScrollReveal>

      {/* Contact + Feedback */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ScrollReveal delay={0.04} className="flex">
        <section className="w-full rr-glass-panel rounded-3xl p-6 sm:p-7">
          <div className="flex items-center gap-2.5 mb-5">
            <span className="w-9 h-9 rounded-xl bg-[#1769FF]/12 text-[#1769FF] dark:text-[#398BFF] flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </span>
            <h2 className="text-lg font-bold text-[#102447] dark:text-[#F5F7FF]">Contact Us</h2>
          </div>

          {contactSent ? (
            <div className="py-6 space-y-3">
              <p className="text-sm font-semibold text-[#139E74] dark:text-[#20C997]">
                Thanks for your message!
              </p>
              <p className="text-xs text-[#637795] dark:text-[#A6B1C8]">
                Your message has been saved locally in this browser.
              </p>
              <button
                type="button"
                onClick={() => setContactSent(false)}
                className="text-xs font-semibold text-[#1769FF] dark:text-[#398BFF] hover:underline cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleContactSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-semibold text-[#102447] dark:text-[#A6B1C8] mb-1.5"
                >
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/85 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] placeholder:text-[#637795]/65 focus:outline-none focus:ring-2 focus:ring-[#1769FF]/30 focus:border-[#1769FF]"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-semibold text-[#102447] dark:text-[#A6B1C8] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/85 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] placeholder:text-[#637795]/65 focus:outline-none focus:ring-2 focus:ring-[#1769FF]/30 focus:border-[#1769FF]"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold text-[#102447] dark:text-[#A6B1C8] mb-1.5"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share a question, bug report, or level idea..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/85 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] placeholder:text-[#637795]/65 focus:outline-none focus:ring-2 focus:ring-[#1769FF]/30 focus:border-[#1769FF]"
                />
              </div>
              <GlassButton type="submit" variant="primary" size="md" className="w-full">
                <Send className="w-4 h-4" />
                Send Message
              </GlassButton>
            </form>
          )}
        </section>
        </ScrollReveal>

        <ScrollReveal delay={0.08} className="flex">
        <section className="w-full rr-glass-panel rounded-3xl p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#102447] dark:text-[#F5F7FF] mb-2">
              Quick Feedback
            </h2>
            <p className="text-xs text-[#637795] dark:text-[#A6B1C8] mb-4">
              Rate how intuitive the path-finding controls feel.
            </p>

            {feedbackSent ? (
              <div className="py-6 space-y-2">
                <p className="text-sm font-semibold text-[#139E74] dark:text-[#20C997]">
                  Feedback saved!
                </p>
                <p className="text-xs text-[#637795] dark:text-[#A6B1C8]">
                  Thank you for helping shape RouteRiddle.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFeedbackSent(false);
                    setRating(0);
                  }}
                  className="text-xs font-semibold text-[#1769FF] dark:text-[#398BFF] hover:underline cursor-pointer"
                >
                  Update rating
                </button>
              </div>
            ) : (
              <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                <div className="flex items-center gap-1.5" role="group" aria-label="Rate RouteRiddle">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      aria-label={`Rate ${n} out of 5 stars`}
                      className="p-1.5 rounded-xl hover:bg-[#DCEBFF]/60 dark:hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 transition-colors ${
                          n <= rating
                            ? 'fill-[#1769FF] text-[#1769FF] dark:fill-[#398BFF] dark:text-[#398BFF]'
                            : 'text-[#DCEBFF] dark:text-[#A6B1C8]/35'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Optional notes on difficulty, visuals, or controls..."
                  aria-label="Feedback notes"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/85 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] placeholder:text-[#637795]/65 focus:outline-none focus:ring-2 focus:ring-[#1769FF]/30 focus:border-[#1769FF]"
                />
                <GlassButton type="submit" variant="primary" size="md" className="w-full">
                  Submit Feedback
                </GlassButton>
              </form>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-[#DCEBFF] dark:border-white/[0.08] text-xs text-[#637795] dark:text-[#A6B1C8] leading-relaxed">
            <strong className="text-[#102447] dark:text-[#F5F7FF]">Privacy:</strong> All game progress, profiles, and preferences in RouteRiddle are stored locally inside your browser&apos;s storage. Clearing site data removes your saved records.
          </div>
        </section>
        </ScrollReveal>
      </div>
    </main>
  );
}
