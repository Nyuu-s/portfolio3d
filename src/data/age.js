// Used for "I am ... years old" in the About section.
// This file is public: the month is precise enough, no need for the real day.
const BIRTH_DATE = '1999-06-01' // TODO: put the right month

export function getAge(today = new Date()) {
    const [year, month, day] = BIRTH_DATE.split('-').map(Number)
    const hadBirthday = 
        today.getMonth() + 1 > month || 
        (today.getMonth() + 1 === month && today.getDate() >= day)

    return today.getFullYear() - year - (hadBirthday ? 0 : 1)
}
