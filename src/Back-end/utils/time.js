const pad = (num) => String(num).padStart(2, '0');

function getFormattedTime() {
    const now = new Date();

    const hour = pad(now.getHours());
    const minute = pad(now.getMinutes());
    const second = pad(now.getSeconds());

    const day = pad(now.getDate());
    const month = pad(now.getMonth() + 1);
    const year = now.getFullYear();

    const formattedString =
        `\x1b[1m\x1b[34m[${hour}:${minute}:${second}][${day}/${month}/${year}]:\x1b[0m`;

    return formattedString;
}

module.exports = getFormattedTime;
