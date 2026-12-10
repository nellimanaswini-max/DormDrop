/**
 * Curated campus config — shared between Register.jsx, Profile.jsx,
 * and the campus-verification flow.
 *
 * Keep this file in sync with backend/config/campuses.js.
 * Adding a new college in the future only requires editing both files.
 */
export const CAMPUSES = [
    {
        value: "NIAT",
        label: "NIAT",
        domains: ["niat.ac.in"],
    },
    {
        value: "MLRIT",
        label: "MLRIT",
        domains: ["mlrit.ac.in", "mlrinstitutions.ac.in"],
    },
    {
        value: "JNTUH",
        label: "JNTUH",
        domains: ["jntuh.ac.in", "students.jntuh.ac.in"],
    },
    {
        value: "CBIT",
        label: "CBIT",
        domains: ["cbit.ac.in", "student.cbit.ac.in"],
    },
    {
        value: "VNRVJIET",
        label: "VNR VJIET",
        domains: ["vnrvjiet.ac.in", "vnrvjiet.in"],
    },
    {
        value: "Other",
        label: "Other",
        domains: [], // Not supported for verification
    },
];

/** Returns the campus entry for a given value key, or undefined. */
export const getCampus = (value) => CAMPUSES.find((c) => c.value === value);

/** Returns the domain hint string for a campus (e.g. "@mlrit.ac.in"). */
export const getDomainHint = (value) => {
    const campus = getCampus(value);
    if (!campus || campus.domains.length === 0) return null;
    return "@" + campus.domains[0];
};
