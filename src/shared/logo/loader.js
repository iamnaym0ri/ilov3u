// The page loader's tiny "<3" (PageLoader.jsx): the logo's small drawing (brand/logo/svg/icon-small.svg,
// for 48 px and under), in two pieces so the pair can keep each other company while a page loads.
// PageLoader.css moves them. No faces at this size.
import { smallLtSvg, smallThreeSvg } from "./art.js";

export const loaderMarkup = () => `<i class="page-loader__one page-loader__one--lt">${smallLtSvg()}</i><i class="page-loader__one page-loader__one--three">${smallThreeSvg()}</i>`;
