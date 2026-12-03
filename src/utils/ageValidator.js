export const isValidBouncerAge = (dateOfBirth) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
        return false;
    }

    const [year, month, day] = dateOfBirth.split("-").map(Number);
    const dob = new Date(year, month - 1, day);

    // Reject impossible dates and future birthdays
    if (
        dob.getFullYear() !== year ||
        dob.getMonth() !== month - 1 ||
        dob.getDate() !== day
    ) {
        return false;
    }

    const today = new Date();

    let age = today.getFullYear() - year;

    if (
        today.getMonth() < month - 1 ||
        (today.getMonth() === month - 1 && today.getDate() < day)
    ) {
        age--;
    }

    return age >= 20 && age <= 40;
};