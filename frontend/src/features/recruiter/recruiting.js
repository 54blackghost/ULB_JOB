const normal = (skill) => skill.trim().toLowerCase();
// Plus la candidature est avancée, plus elle remonte.
const progress = { shortlisted: 2, reviewing: 1, pending: 0 };

/** Classe les candidatures : avancement d'abord, puis compétences communes avec l'offre. */
export const rankCandidates = (applications) =>
  applications
    .map((a) => {
      const owned = new Set((a.candidate?.profile_skills ?? []).map((s) => normal(s.skills.name)));
      const wanted = a.job.required_skills ?? [];
      return {
        ...a,
        matches: wanted.filter((s) => owned.has(normal(s))).length,
        wanted: wanted.length,
      };
    })
    .filter((a) => a.candidate && (a.status === "shortlisted" || a.matches > 0))
    .sort(
      (a, b) =>
        progress[b.status] - progress[a.status] ||
        b.matches / (b.wanted || 1) - a.matches / (a.wanted || 1),
    );
