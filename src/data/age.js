const BIRTH_DATE = '1999-04-01' 

export function getAge(today = new Date()) {
    const [year, month, day] = BIRTH_DATE.split('-').map(Number)
    const hadBirthday = 
        today.getMonth() + 1 > month || 
        (today.getMonth() + 1 === month && today.getDate() >= day)

    return today.getFullYear() - year - (hadBirthday ? 0 : 1)
}
