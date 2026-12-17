import dayjs from "dayjs";

/**
 * Formats date into a human-readable string, standard for Pomidor
 * @param value
 * @param showTime Whether to include the time in the formatted string
 * @returns
 */
export const formatDate = (value: Date, showTime: boolean = false) => {
  if (!value) {
    console.warn("formatDate called with nullish date");
    return "" + value;
  }
  return dayjs(value).format("DD MMM YYYY" + (showTime ? " HH:mm:ss" : ""));
};
export default { formatDate };
