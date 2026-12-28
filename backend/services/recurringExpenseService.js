
function formatDate(date) {
    return date.toISOString().split("T")[0];
}

function parseDate(dateString) {
    const [year, month, day] = dateString
        .toString()
        .slice(0, 10)
        .split("-")
        .map(Number);

    return new Date(Date.UTC(year, month - 1, day));
}

function getNextPaymentDate(currentDate, frequency, startDate) {
    const current = parseDate(currentDate);
    const start = parseDate(startDate);

    if (frequency === "daily") {
        current.setUTCDate(current.getUTCDate() + 1);
    }

    else if (frequency === "weekly") {
        current.setUTCDate(current.getUTCDate() + 7);
    }

    else if (frequency === "monthly") {
        const originalDay = start.getUTCDate();

        const nextMonth = new Date(Date.UTC(
            current.getUTCFullYear(),
            current.getUTCMonth() + 1,
            1
        ));

        const lastDay = new Date(Date.UTC(
            nextMonth.getUTCFullYear(),
            nextMonth.getUTCMonth() + 1,
            0
        )).getUTCDate();

        nextMonth.setUTCDate(Math.min(originalDay, lastDay));
        return formatDate(nextMonth);
    }

    else if (frequency === "yearly") {
        const originalMonth = start.getUTCMonth();
        const originalDay = start.getUTCDate();

        const nextYear = current.getUTCFullYear() + 1;

        const lastDay = new Date(Date.UTC(
            nextYear,
            originalMonth + 1,
            0
        )).getUTCDate();

        return formatDate(new Date(Date.UTC(
            nextYear,
            originalMonth,
            Math.min(originalDay, lastDay)
        )));
    }

    return formatDate(current);
}

module.exports = { getNextPaymentDate };
