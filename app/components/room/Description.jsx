const Description = ({ title, content }) => (
  <div id="description" className="panel" style={{ backgroundColor: "#594B00" }}>
    <div className="max-w-4xl mx-auto text-center">
      <h2
        className="section-title mb-(--space-block)"
        style={{ color: "#fff" }}
      >
        {title || "Description About Stay"}
      </h2>

      <p
        className="text-sm md:text-base text-white/90 leading-relaxed"
        style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
      >
        {content || "Your peaceful Kerala retreat by the backwaters of Alappuzha."}
      </p>
    </div>
  </div>
);

export default Description;
