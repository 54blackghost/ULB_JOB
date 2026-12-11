export const SectionHeading = ({ eyebrow, title, light = false, center = false }) => {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
      <h2 className={`mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl ${light ? "text-navy-foreground" : "text-navy"}`}>{title}</h2>
    </div>
  );
}
export default SectionHeading;