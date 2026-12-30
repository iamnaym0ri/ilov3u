// When each question comes (round 8). A week has seven kinds of day, so no two evenings in a row feel alike, and nobody gets five
// odd ones or five heavy ones after each other. What people who use such apps write: they love the ones they would never have
// thought of asking, about each other and about the two of them; they tire of odd ones in a row, of the same question in
// other words, and of being asked something heavy every day (owner/QUESTIONS.md).
//
// The numbers are places in questions.js, from 1. Both phones must come to the same question, so nothing here may change for
// days that have been: a new order gets a new SINCE.
export const SINCE = "2027-01-01";
/** What there was before, one after the other, until SINCE. */
export const BEFORE = 366;

/** U: the two of them. G: how well they know each other. L: everyday life. F: play. T: tender. W: what's still to come. */
export const KINDS = Object.freeze({
  U: [404, 5, 45, 407, 418, 409, 406, 415, 122, 425, 9, 136, 405, 309, 85, 235, 416, 43, 200, 424, 357, 118, 300, 414, 83, 231, 423, 39, 178, 349, 413, 114, 285, 422, 77, 220, 30, 412, 162, 341, 113, 421, 280, 74, 411, 214, 29, 159, 420, 331, 105, 410, 262, 66, 210, 419, 18, 151, 408, 322, 90, 250, 417, 53, 207],
  G: [2, 369, 368, 398, 3, 378, 44, 367, 400, 385, 14, 370, 126, 382, 239, 394, 61, 373, 143, 386, 338, 397, 111, 376, 205, 389, 35, 402, 140, 380, 291, 392, 98, 371, 189, 383, 23, 395, 130, 374, 243, 387, 72, 399, 179, 377, 365, 390, 117, 403, 224, 381, 40, 393, 141, 372, 327, 384, 101, 396, 192, 375, 26, 388, 134, 401, 277, 379, 81, 391, 186],
  L: [1, 6, 7, 17, 21, 10, 16, 4, 11, 169, 302, 79, 223, 353, 148, 288, 64, 208, 340, 123, 265, 42, 188, 321, 106, 253, 24, 174, 308, 87, 233, 361, 157, 293, 70, 213, 346, 135, 276, 51, 199, 330, 115, 257, 32, 180, 315, 96, 238, 366, 164, 298, 78, 221, 351, 145, 284, 62, 206, 337, 120, 264, 38, 187, 319, 104, 247, 15, 173, 307, 86, 227, 358, 153, 290, 68, 211, 344, 131, 275, 47, 197, 326, 112, 256, 31, 176, 314, 94, 236, 364, 161, 297, 76, 219, 350, 142, 283, 60, 203, 334, 119, 263, 37, 185, 318, 102, 242, 12, 172, 306, 80, 226, 356, 149, 289, 67, 209, 342, 127, 272, 46, 193, 325, 108, 254, 27, 175, 311, 91, 234, 363, 160, 296, 75, 217, 347, 138, 282, 55, 201, 333, 116, 260, 33, 183, 316, 100, 240],
  F: [486, 13, 491, 36, 495, 492, 48, 496, 34, 493, 19, 150, 270, 57, 182, 310, 487, 103, 246, 20, 152, 279, 71, 494, 191, 313, 107, 249, 22, 158, 500, 281, 82, 196, 323, 124, 251, 490, 25, 163, 286, 84, 212, 329, 499, 125, 258, 28, 165, 292, 88, 222, 489, 336, 128, 261, 49, 170, 299, 498, 89, 230, 345, 133, 266, 52, 488, 177, 301, 95, 232, 352, 146, 497, 269, 54, 181, 304, 99, 244],
  T: [426, 110, 427, 63, 360, 184, 452, 132, 255, 428, 50, 429, 195, 440, 274, 93, 451, 218, 436, 324, 155, 447, 259, 432, 56, 443, 198, 295, 455, 97, 439, 225, 335, 450, 166, 435, 267, 446, 59, 202, 431, 303, 442, 139, 229, 454, 348, 438, 168, 449, 268, 69, 434, 204, 445, 312, 144, 430, 241, 441, 355, 453, 171, 271, 437, 73, 448, 215, 320, 433, 147, 444, 245],
  W: [474, 8, 458, 41, 477, 137, 460, 92, 470, 129, 58, 456, 228, 469, 328, 483, 121, 466, 252, 480, 343, 463, 167, 476, 287, 459, 362, 472, 216, 485, 317, 468, 109, 482, 248, 465, 339, 156, 479, 278, 462, 359, 475, 194, 457, 305, 471, 65, 484, 237, 467, 332, 481, 154, 464, 273, 478, 354, 461, 190, 473, 294],
});
const WEEK = ["U", "G", "L", "F", "T", "W", "L"];

const taken = Object.fromEntries(Object.keys(KINDS).map((kind) => [kind, 0]));
const weeks = Math.min(...Object.keys(KINDS).map((kind) => Math.floor(KINDS[kind].length / WEEK.filter((day) => day === kind).length)));
/** The order of the days, as places from 0. */
export const ORDER = Object.freeze(Array.from({ length: weeks }, () => WEEK.map((kind) => KINDS[kind][taken[kind]++] - 1)).flat());
/** The ones the weeks have no room for: "ask us another" gives one of these, so a question never comes twice because of it. */
export const SPARE = Object.freeze(Object.keys(KINDS).flatMap((kind) => KINDS[kind].slice(taken[kind])).map((place) => place - 1).sort((a, b) => ((a * 37) % 101) - ((b * 37) % 101) || a - b));
