/**
 * Curated campus config — single source of truth for both backend and frontend.
 *
 * value   : the campus key stored in User.campus (must match Register.jsx options)
 * label   : human-readable display name shown in dropdowns
 * domains : accepted official email domain(s) for campus verification
 *           A reviewer email is accepted if it ends with one of these domains
 *           (e.g. student@mlrit.ac.in and student@mlrinstitutions.ac.in both work for MLRIT).
 *           An empty domains array means the campus is listed but NOT yet supported
 *           for email verification.
 */
const CAMPUSES = [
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

module.exports = { CAMPUSES };
