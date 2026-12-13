import { faqQuestions } from './faq-data';

export default function Faq() {
  return (
    <section className="method faq" id="faq" aria-labelledby="faq-title">
      <div className="shell faq-grid">
        <div className="faq-rail">
          <p className="eyebrow">02 / Tanya jawab</p>
          <h2 id="faq-title">Pertanyaan umum</h2>
          <p className="faq-lead">
            Detail mengenai pembacaan dokumen, cara kerja bobot skor, dan penanganan privasi saat analisis berlangsung.
          </p>
          <a className="secondary faq-cta" href="#main">Kembali ke unggah CV</a>
        </div>
        <div className="questions">
          {faqQuestions.map(({ question, answer }) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
