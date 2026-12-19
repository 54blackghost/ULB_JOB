export const SectionHeading = ({ eyebrow, title, light = false, center = false, as: Heading = "h2" }) => {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
      <Heading className={`mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl ${light ? "text-navy-foreground" : "text-navy"}`}>{title}</Heading>
    </div>
  );
}
export default SectionHeading;