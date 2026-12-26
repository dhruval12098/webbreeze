import Photo from "@/components/common/Photo";

const LOOKS = ["bg-[#0C550B] text-white", "bg-[#FFF9D9] text-[#173A00]", "bg-[#594B00] text-white"];
const LONGEST = 450; // a card with more text could be taller than the screen, so then the cards do not stop and stack

// The cards stack on top of each other while scrolling. It is all done by the browser: see `.stack` in globals.css.
const NearbyPlace = ({ places }) => {
  const stacks = places.every((place) => (place.description || "").length <= LONGEST);

  return (
    <section className="section">
      <div className="section-head">
        <h2 className="section-title">Nearby Places</h2>
      </div>

      <ol className={stacks ? "stack" : "space-y-6"} style={{ "--count": places.length }}>
        {places.map((place, i) => (
          <li key={place.id} className="stack-place" style={{ "--i": i }}>
            <article className={`stack-card rounded-3xl overflow-clip flex flex-col md:min-h-[min(66vh,34rem)] ${i % 2 ? "md:flex-row-reverse" : "md:flex-row"} ${LOOKS[i % LOOKS.length]}`}>
              <div className="relative overflow-clip h-[34vh] md:h-auto md:w-[58%] shrink-0 bg-[#173A00]">
                {place.image_url && <Photo src={place.image_url} alt={place.title || ""} sizes="(min-width: 768px) 56vw, 92vw" className="stack-photo" />}
              </div>
              <div className="flex-1 p-5 md:p-10 lg:p-14 flex flex-col justify-center">
                <p aria-hidden className="font-serif italic text-4xl md:text-6xl opacity-60">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="stack-text mt-2 md:mt-4 font-serif italic text-2xl md:text-3xl lg:text-4xl leading-tight">{place.title}</h3>
                <p className="stack-text mt-3 md:mt-5 text-sm md:text-base leading-relaxed">{place.description}</p>
              </div>
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default NearbyPlace;
