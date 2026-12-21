import { getLanguage, t } from './i18n.js';
import { highlightCodeLine } from './win11/syntax-highlight.js';

/*
 * Logos: Simple Icons 13.21 (CC0; Git excluded). Java has no Simple Icons entry
 * for trademark reasons, so the OpenJDK mark is drawn in Java's orange.
 * Brand colours that disappear on the dark ground (pure black) get a
 * theme-specific fill instead.
 *
 * Code: trimmed but otherwise verbatim excerpts from the linked repositories.
 */
const ICON_PATHS = {
  openjdk: "M11.915 0 11.7.215C9.515 2.4 7.47 6.39 6.046 10.483c-1.064 1.024-3.633 2.81-3.711 3.551-.093.87 1.746 2.611 1.55 3.235-.198.625-1.304 1.408-1.014 1.939.1.188.823.011 1.277-.491a13.389 13.389 0 0 0-.017 2.14c.076.906.27 1.668.643 2.232.372.563.956.911 1.667.911.397 0 .727-.114 1.024-.264.298-.149.571-.33.91-.5.68-.34 1.634-.666 3.53-.604 1.903.062 2.872.39 3.559.704.687.314 1.15.664 1.925.664.767 0 1.395-.336 1.807-.9.412-.563.631-1.33.72-2.24.06-.623.055-1.32 0-2.066.454.45 1.117.604 1.213.424.29-.53-.816-1.314-1.013-1.937-.198-.624 1.642-2.366 1.549-3.236-.08-.748-2.707-2.568-3.748-3.586C16.428 6.374 14.308 2.394 12.13.215zm.175 6.038a2.95 2.95 0 0 1 2.943 2.942 2.95 2.95 0 0 1-2.943 2.943A2.95 2.95 0 0 1 9.148 8.98a2.95 2.95 0 0 1 2.942-2.942zM8.685 7.983a3.515 3.515 0 0 0-.145.997c0 1.951 1.6 3.55 3.55 3.55 1.95 0 3.55-1.598 3.55-3.55 0-.329-.046-.648-.132-.951.334.095.64.208.915.336a42.699 42.699 0 0 1 2.042 5.829c.678 2.545 1.01 4.92.846 6.607-.082.844-.29 1.51-.606 1.94-.315.431-.713.651-1.315.651-.593 0-.932-.27-1.673-.61-.741-.338-1.825-.694-3.792-.758-1.974-.064-3.073.293-3.821.669-.375.188-.659.373-.911.5s-.466.2-.752.2c-.53 0-.876-.209-1.16-.64-.285-.43-.474-1.101-.545-1.948-.141-1.693.176-4.069.823-6.614a43.155 43.155 0 0 1 1.934-5.783c.348-.167.749-.31 1.192-.425zm-3.382 4.362a.216.216 0 0 1 .13.031c-.166.56-.323 1.116-.463 1.665a33.849 33.849 0 0 0-.547 2.555 3.9 3.9 0 0 0-.2-.39c-.58-1.012-.914-1.642-1.16-2.08.315-.24 1.679-1.755 2.24-1.781zm13.394.01c.562.027 1.926 1.543 2.24 1.783-.246.438-.58 1.068-1.16 2.08a4.428 4.428 0 0 0-.163.309 32.354 32.354 0 0 0-.562-2.49 40.579 40.579 0 0 0-.482-1.652.216.216 0 0 1 .127-.03z",
  springboot: "m23.693 10.7058-4.73-8.1844c-.4094-.7106-1.4166-1.2942-2.2402-1.2942H7.2725c-.819 0-1.8308.5836-2.2402 1.2942L.307 10.7058c-.4095.7106-.4095 1.873 0 2.5837l4.7252 8.189c.4094.7107 1.4166 1.2943 2.2402 1.2943h9.455c.819 0 1.826-.5836 2.2402-1.2942l4.7252-8.189c.4095-.7107.4095-1.8732 0-2.5838zM10.9763 5.7547c0-.5365.4377-.9742.9742-.9742s.9742.4377.9742.9742v5.8217c0 .5366-.4377.9742-.9742.9742s-.9742-.4376-.9742-.9742zm.9742 12.4294c-3.6427 0-6.6077-2.965-6.6077-6.6077.0047-2.0896.993-4.0521 2.6685-5.304a.8657.8657 0 0 1 1.2142.1788.8657.8657 0 0 1-.1788 1.2143c-2.1602 1.6048-2.612 4.6592-1.0072 6.8194 1.6049 2.1603 4.6593 2.612 6.8195 1.0072 1.2378-.9177 1.9673-2.372 1.9673-3.9157a4.8972 4.8972 0 0 0-1.9861-3.925c-.386-.2824-.466-.8284-.1836-1.2143.2824-.386.8283-.466 1.2143-.1835 1.6895 1.2471 2.6826 3.2238 2.6873 5.3228 0 3.6474-2.965 6.6077-6.6077 6.6077z",
  kotlin: "M24 24H0V0h24L12 12Z",
  python: "M14.25.18l.9.2.73.26.59.3.45.32.34.34.25.34.16.33.1.3.04.26.02.2-.01.13V8.5l-.05.63-.13.55-.21.46-.26.38-.3.31-.33.25-.35.19-.35.14-.33.1-.3.07-.26.04-.21.02H8.77l-.69.05-.59.14-.5.22-.41.27-.33.32-.27.35-.2.36-.15.37-.1.35-.07.32-.04.27-.02.21v3.06H3.17l-.21-.03-.28-.07-.32-.12-.35-.18-.36-.26-.36-.36-.35-.46-.32-.59-.28-.73-.21-.88-.14-1.05-.05-1.23.06-1.22.16-1.04.24-.87.32-.71.36-.57.4-.44.42-.33.42-.24.4-.16.36-.1.32-.05.24-.01h.16l.06.01h8.16v-.83H6.18l-.01-2.75-.02-.37.05-.34.11-.31.17-.28.25-.26.31-.23.38-.2.44-.18.51-.15.58-.12.64-.1.71-.06.77-.04.84-.02 1.27.05zm-6.3 1.98l-.23.33-.08.41.08.41.23.34.33.22.41.09.41-.09.33-.22.23-.34.08-.41-.08-.41-.23-.33-.33-.22-.41-.09-.41.09zm13.09 3.95l.28.06.32.12.35.18.36.27.36.35.35.47.32.59.28.73.21.88.14 1.04.05 1.23-.06 1.23-.16 1.04-.24.86-.32.71-.36.57-.4.45-.42.33-.42.24-.4.16-.36.09-.32.05-.24.02-.16-.01h-8.22v.82h5.84l.01 2.76.02.36-.05.34-.11.31-.17.29-.25.25-.31.24-.38.2-.44.17-.51.15-.58.13-.64.09-.71.07-.77.04-.84.01-1.27-.04-1.07-.14-.9-.2-.73-.25-.59-.3-.45-.33-.34-.34-.25-.34-.16-.33-.1-.3-.04-.25-.02-.2.01-.13v-5.34l.05-.64.13-.54.21-.46.26-.38.3-.32.33-.24.35-.2.35-.14.33-.1.3-.06.26-.04.21-.02.13-.01h5.84l.69-.05.59-.14.5-.21.41-.28.33-.32.27-.35.2-.36.15-.36.1-.35.07-.32.04-.28.02-.21V6.07h2.09l.14.01zm-6.47 14.25l-.23.33-.08.41.08.41.23.33.33.23.41.08.41-.08.33-.23.23-.33.08-.41-.08-.41-.23-.33-.33-.23-.41-.08-.41.08z",
  postgresql: "M23.5594 14.7228a.5269.5269 0 0 0-.0563-.1191c-.139-.2632-.4768-.3418-1.0074-.2321-1.6533.3411-2.2935.1312-2.5256-.0191 1.342-2.0482 2.445-4.522 3.0411-6.8297.2714-1.0507.7982-3.5237.1222-4.7316a1.5641 1.5641 0 0 0-.1509-.235C21.6931.9086 19.8007.0248 17.5099.0005c-1.4947-.0158-2.7705.3461-3.1161.4794a9.449 9.449 0 0 0-.5159-.0816 8.044 8.044 0 0 0-1.3114-.1278c-1.1822-.0184-2.2038.2642-3.0498.8406-.8573-.3211-4.7888-1.645-7.2219.0788C.9359 2.1526.3086 3.8733.4302 6.3043c.0409.818.5069 3.334 1.2423 5.7436.4598 1.5065.9387 2.7019 1.4334 3.582.553.9942 1.1259 1.5933 1.7143 1.7895.4474.1491 1.1327.1441 1.8581-.7279.8012-.9635 1.5903-1.8258 1.9446-2.2069.4351.2355.9064.3625 1.39.3772a.0569.0569 0 0 0 .0004.0041 11.0312 11.0312 0 0 0-.2472.3054c-.3389.4302-.4094.5197-1.5002.7443-.3102.064-1.1344.2339-1.1464.8115-.0025.1224.0329.2309.0919.3268.2269.4231.9216.6097 1.015.6331 1.3345.3335 2.5044.092 3.3714-.6787-.017 2.231.0775 4.4174.3454 5.0874.2212.5529.7618 1.9045 2.4692 1.9043.2505 0 .5263-.0291.8296-.0941 1.7819-.3821 2.5557-1.1696 2.855-2.9059.1503-.8707.4016-2.8753.5388-4.1012.0169-.0703.0357-.1207.057-.1362.0007-.0005.0697-.0471.4272.0307a.3673.3673 0 0 0 .0443.0068l.2539.0223.0149.001c.8468.0384 1.9114-.1426 2.5312-.4308.6438-.2988 1.8057-1.0323 1.5951-1.6698zM2.371 11.8765c-.7435-2.4358-1.1779-4.8851-1.2123-5.5719-.1086-2.1714.4171-3.6829 1.5623-4.4927 1.8367-1.2986 4.8398-.5408 6.108-.13-.0032.0032-.0066.0061-.0098.0094-2.0238 2.044-1.9758 5.536-1.9708 5.7495-.0002.0823.0066.1989.0162.3593.0348.5873.0996 1.6804-.0735 2.9184-.1609 1.1504.1937 2.2764.9728 3.0892.0806.0841.1648.1631.2518.2374-.3468.3714-1.1004 1.1926-1.9025 2.1576-.5677.6825-.9597.5517-1.0886.5087-.3919-.1307-.813-.5871-1.2381-1.3223-.4796-.839-.9635-2.0317-1.4155-3.5126zm6.0072 5.0871c-.1711-.0428-.3271-.1132-.4322-.1772.0889-.0394.2374-.0902.4833-.1409 1.2833-.2641 1.4815-.4506 1.9143-1.0002.0992-.126.2116-.2687.3673-.4426a.3549.3549 0 0 0 .0737-.1298c.1708-.1513.2724-.1099.4369-.0417.156.0646.3078.26.3695.4752.0291.1016.0619.2945-.0452.4444-.9043 1.2658-2.2216 1.2494-3.1676 1.0128zm2.094-3.988-.0525.141c-.133.3566-.2567.6881-.3334 1.003-.6674-.0021-1.3168-.2872-1.8105-.8024-.6279-.6551-.9131-1.5664-.7825-2.5004.1828-1.3079.1153-2.4468.079-3.0586-.005-.0857-.0095-.1607-.0122-.2199.2957-.2621 1.6659-.9962 2.6429-.7724.4459.1022.7176.4057.8305.928.5846 2.7038.0774 3.8307-.3302 4.7363-.084.1866-.1633.3629-.2311.5454zm7.3637 4.5725c-.0169.1768-.0358.376-.0618.5959l-.146.4383a.3547.3547 0 0 0-.0182.1077c-.0059.4747-.054.6489-.115.8693-.0634.2292-.1353.4891-.1794 1.0575-.11 1.4143-.8782 2.2267-2.4172 2.5565-1.5155.3251-1.7843-.4968-2.0212-1.2217a6.5824 6.5824 0 0 0-.0769-.2266c-.2154-.5858-.1911-1.4119-.1574-2.5551.0165-.5612-.0249-1.9013-.3302-2.6462.0044-.2932.0106-.5909.019-.8918a.3529.3529 0 0 0-.0153-.1126 1.4927 1.4927 0 0 0-.0439-.208c-.1226-.4283-.4213-.7866-.7797-.9351-.1424-.059-.4038-.1672-.7178-.0869.067-.276.1831-.5875.309-.9249l.0529-.142c.0595-.16.134-.3257.213-.5012.4265-.9476 1.0106-2.2453.3766-5.1772-.2374-1.0981-1.0304-1.6343-2.2324-1.5098-.7207.0746-1.3799.3654-1.7088.5321a5.6716 5.6716 0 0 0-.1958.1041c.0918-1.1064.4386-3.1741 1.7357-4.4823a4.0306 4.0306 0 0 1 .3033-.276.3532.3532 0 0 0 .1447-.0644c.7524-.5706 1.6945-.8506 2.802-.8325.4091.0067.8017.0339 1.1742.081 1.939.3544 3.2439 1.4468 4.0359 2.3827.8143.9623 1.2552 1.9315 1.4312 2.4543-1.3232-.1346-2.2234.1268-2.6797.779-.9926 1.4189.543 4.1729 1.2811 5.4964.1353.2426.2522.4522.2889.5413.2403.5825.5515.9713.7787 1.2552.0696.087.1372.1714.1885.245-.4008.1155-1.1208.3825-1.0552 1.717-.0123.1563-.0423.4469-.0834.8148-.0461.2077-.0702.4603-.0994.7662zm.8905-1.6211c-.0405-.8316.2691-.9185.5967-1.0105a2.8566 2.8566 0 0 0 .135-.0406 1.202 1.202 0 0 0 .1342.103c.5703.3765 1.5823.4213 3.0068.1344-.2016.1769-.5189.3994-.9533.6011-.4098.1903-1.0957.333-1.7473.3636-.7197.0336-1.0859-.0807-1.1721-.151zm.5695-9.2712c-.0059.3508-.0542.6692-.1054 1.0017-.055.3576-.112.7274-.1264 1.1762-.0142.4368.0404.8909.0932 1.3301.1066.887.216 1.8003-.2075 2.7014a3.5272 3.5272 0 0 1-.1876-.3856c-.0527-.1276-.1669-.3326-.3251-.6162-.6156-1.1041-2.0574-3.6896-1.3193-4.7446.3795-.5427 1.3408-.5661 2.1781-.463zm.2284 7.0137a12.3762 12.3762 0 0 0-.0853-.1074l-.0355-.0444c.7262-1.1995.5842-2.3862.4578-3.4385-.0519-.4318-.1009-.8396-.0885-1.2226.0129-.4061.0666-.7543.1185-1.0911.0639-.415.1288-.8443.1109-1.3505.0134-.0531.0188-.1158.0118-.1902-.0457-.4855-.5999-1.938-1.7294-3.253-.6076-.7073-1.4896-1.4972-2.6889-2.0395.5251-.1066 1.2328-.2035 2.0244-.1859 2.0515.0456 3.6746.8135 4.8242 2.2824a.908.908 0 0 1 .0667.1002c.7231 1.3556-.2762 6.2751-2.9867 10.5405zm-8.8166-6.1162c-.025.1794-.3089.4225-.6211.4225a.5821.5821 0 0 1-.0809-.0056c-.1873-.026-.3765-.144-.5059-.3156-.0458-.0605-.1203-.178-.1055-.2844.0055-.0401.0261-.0985.0925-.1488.1182-.0894.3518-.1226.6096-.0867.3163.0441.6426.1938.6113.4186zm7.9305-.4114c.0111.0792-.049.201-.1531.3102-.0683.0717-.212.1961-.4079.2232a.5456.5456 0 0 1-.075.0052c-.2935 0-.5414-.2344-.5607-.3717-.024-.1765.2641-.3106.5611-.352.297-.0414.6111.0088.6356.1851z",
  mysql: "M16.405 5.501c-.115 0-.193.014-.274.033v.013h.014c.054.104.146.18.214.273.054.107.1.214.154.32l.014-.015c.094-.066.14-.172.14-.333-.04-.047-.046-.094-.08-.14-.04-.067-.126-.1-.18-.153zM5.77 18.695h-.927a50.854 50.854 0 00-.27-4.41h-.008l-1.41 4.41H2.45l-1.4-4.41h-.01a72.892 72.892 0 00-.195 4.41H0c.055-1.966.192-3.81.41-5.53h1.15l1.335 4.064h.008l1.347-4.064h1.095c.242 2.015.384 3.86.428 5.53zm4.017-4.08c-.378 2.045-.876 3.533-1.492 4.46-.482.716-1.01 1.073-1.583 1.073-.153 0-.34-.046-.566-.138v-.494c.11.017.24.026.386.026.268 0 .483-.075.647-.222.197-.18.295-.382.295-.605 0-.155-.077-.47-.23-.944L6.23 14.615h.91l.727 2.36c.164.536.233.91.205 1.123.4-1.064.678-2.227.835-3.483zm12.325 4.08h-2.63v-5.53h.885v4.85h1.745zm-3.32.135l-1.016-.5c.09-.076.177-.158.255-.25.433-.506.648-1.258.648-2.253 0-1.83-.718-2.746-2.155-2.746-.704 0-1.254.232-1.65.697-.43.508-.646 1.256-.646 2.245 0 .972.19 1.686.574 2.14.35.41.877.615 1.583.615.264 0 .506-.033.725-.098l1.325.772.36-.622zM15.5 17.588c-.225-.36-.337-.94-.337-1.736 0-1.393.424-2.09 1.27-2.09.443 0 .77.167.977.5.224.362.336.936.336 1.723 0 1.404-.424 2.108-1.27 2.108-.445 0-.77-.167-.978-.5zm-1.658-.425c0 .47-.172.856-.516 1.156-.344.3-.803.45-1.384.45-.543 0-1.064-.172-1.573-.515l.237-.476c.438.22.833.328 1.19.328.332 0 .593-.073.783-.22a.754.754 0 00.3-.615c0-.33-.23-.61-.648-.845-.388-.213-1.163-.657-1.163-.657-.422-.307-.632-.636-.632-1.177 0-.45.157-.81.47-1.085.315-.278.72-.415 1.22-.415.512 0 .98.136 1.4.41l-.213.476a2.726 2.726 0 00-1.064-.23c-.283 0-.502.068-.654.206a.685.685 0 00-.248.524c0 .328.234.61.666.85.393.215 1.187.67 1.187.67.433.305.648.63.648 1.168zm9.382-5.852c-.535-.014-.95.04-1.297.188-.1.04-.26.04-.274.167.055.053.063.14.11.214.08.134.218.313.346.407.14.11.28.216.427.31.26.16.555.255.81.416.145.094.293.213.44.313.073.05.12.14.214.172v-.02c-.046-.06-.06-.147-.105-.214-.067-.067-.134-.127-.2-.193a3.223 3.223 0 00-.695-.675c-.214-.146-.682-.35-.77-.595l-.013-.014c.146-.013.32-.066.46-.106.227-.06.435-.047.67-.106.106-.027.213-.06.32-.094v-.06c-.12-.12-.21-.283-.334-.395a8.867 8.867 0 00-1.104-.823c-.21-.134-.476-.22-.697-.334-.08-.04-.214-.06-.26-.127-.12-.146-.19-.34-.275-.514a17.69 17.69 0 01-.547-1.163c-.12-.262-.193-.523-.34-.763-.69-1.137-1.437-1.826-2.586-2.5-.247-.14-.543-.2-.856-.274-.167-.008-.334-.02-.5-.027-.11-.047-.216-.174-.31-.235-.38-.24-1.364-.76-1.644-.072-.18.434.267.862.422 1.082.115.153.26.328.34.5.047.116.06.235.107.356.106.294.207.622.347.897.073.14.153.287.247.413.054.073.146.107.167.227-.094.136-.1.334-.154.5-.24.757-.146 1.693.194 2.25.107.166.362.534.703.393.3-.12.234-.5.32-.835.02-.08.007-.133.048-.187v.015c.094.188.188.367.274.555.206.328.566.668.867.895.16.12.287.328.487.402v-.02h-.015c-.043-.058-.1-.086-.154-.133a3.445 3.445 0 01-.35-.4 8.76 8.76 0 01-.747-1.218c-.11-.21-.202-.436-.29-.643-.04-.08-.04-.2-.107-.24-.1.146-.247.273-.32.453-.127.288-.14.642-.188 1.01-.027.007-.014 0-.027.014-.214-.052-.287-.274-.367-.46-.2-.475-.233-1.238-.06-1.785.047-.14.247-.582.167-.716-.042-.127-.174-.2-.247-.303a2.478 2.478 0 01-.24-.427c-.16-.374-.24-.788-.414-1.162-.08-.173-.22-.354-.334-.513-.127-.18-.267-.307-.368-.52-.033-.073-.08-.194-.027-.274.014-.054.042-.075.094-.09.088-.072.335.022.422.062.247.1.455.194.662.334.094.066.195.193.315.226h.14c.214.047.455.014.655.073.355.114.675.28.962.46a5.953 5.953 0 012.085 2.286c.08.154.115.295.188.455.14.33.313.663.455.982.14.315.275.636.476.897.1.14.502.213.682.286.133.06.34.115.46.188.23.14.454.3.67.454.11.076.443.243.463.378z",
  docker: "M13.983 11.078h2.119a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.119a.185.185 0 00-.185.185v1.888c0 .102.083.185.185.185m-2.954-5.43h2.118a.186.186 0 00.186-.186V3.574a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m0 2.716h2.118a.187.187 0 00.186-.186V6.29a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.887c0 .102.082.185.185.186m-2.93 0h2.12a.186.186 0 00.184-.186V6.29a.185.185 0 00-.185-.185H8.1a.185.185 0 00-.185.185v1.887c0 .102.083.185.185.186m-2.964 0h2.119a.186.186 0 00.185-.186V6.29a.185.185 0 00-.185-.185H5.136a.186.186 0 00-.186.185v1.887c0 .102.084.185.186.186m5.893 2.715h2.118a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m-2.93 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.083.185.185.185m-2.964 0h2.119a.185.185 0 00.185-.185V9.006a.185.185 0 00-.184-.186h-2.12a.186.186 0 00-.186.186v1.887c0 .102.084.185.186.185m-2.92 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.082.185.185.185M23.763 9.89c-.065-.051-.672-.51-1.954-.51-.338.001-.676.03-1.01.087-.248-1.7-1.653-2.53-1.716-2.566l-.344-.199-.226.327c-.284.438-.49.922-.612 1.43-.23.97-.09 1.882.403 2.661-.595.332-1.55.413-1.744.42H.751a.751.751 0 00-.75.748 11.376 11.376 0 00.692 4.062c.545 1.428 1.355 2.48 2.41 3.124 1.18.723 3.1 1.137 5.275 1.137.983.003 1.963-.086 2.93-.266a12.248 12.248 0 003.823-1.389c.98-.567 1.86-1.288 2.61-2.136 1.252-1.418 1.998-2.997 2.553-4.4h.221c1.372 0 2.215-.549 2.68-1.009.309-.293.55-.65.707-1.046l.098-.288Z",
  caddy: "M11.094.47c-.842 0-1.696.092-2.552.288a11.37 11.37 0 0 0-4.87 2.423 10.632 10.632 0 0 0-2.36 2.826A10.132 10.132 0 0 0 .305 8.582c-.398 1.62-.4 3.336-.043 5.048.085.405.183.809.31 1.212a11.85 11.85 0 0 0 1.662 3.729 3.273 3.273 0 0 0-.086.427 3.323 3.323 0 0 0 2.848 3.71 3.279 3.279 0 0 0 1.947-.346c1.045.51 2.17.864 3.339 1.04a11.66 11.66 0 0 0 4.285-.155 11.566 11.566 0 0 0 4.936-2.485 10.643 10.643 0 0 0 2.352-2.894 11.164 11.164 0 0 0 1.356-4.424 11.214 11.214 0 0 0-.498-4.335c.175-.077.338-.175.486-.293a.444.444 89.992 0 0 .001 0c.402-.322.693-.794.777-1.342a2.146 2.146 0 0 0-1.79-2.434 2.115 2.115 0 0 0-1.205.171c-.038-.043-.078-.086-.113-.13a11.693 11.693 0 0 0-3.476-2.93 13.348 13.348 0 0 0-1.76-.81 13.55 13.55 0 0 0-2.06-.613A12.121 12.121 0 0 0 11.093.47Zm.714.328c.345-.004.688.01 1.028.042a9.892 9.892 0 0 1 2.743.639c.984.39 1.89.958 2.707 1.632.803.662 1.502 1.45 2.091 2.328.026.039.048.08.07.12a2.12 2.12 0 0 0-.435 2.646c-.158.114-.97.692-1.634 1.183-.414.308-.733.557-.733.557l.581.68s.296-.276.665-.638c.572-.562 1.229-1.233 1.395-1.403a2.122 2.122 0 0 0 1.907.677 11.229 11.229 0 0 1-.013 4.046 11.41 11.41 0 0 1-1.475 3.897 12.343 12.343 0 0 1-2.079 2.587c-1.19 1.125-2.633 2.022-4.306 2.531a10.826 10.826 0 0 1-3.973.484 11.04 11.04 0 0 1-3.057-.652 3.304 3.304 0 0 0 1.417-2.294 3.275 3.275 0 0 0-.294-1.842c.18-.162.403-.363.656-.6 1.015-.955 2.353-2.303 2.353-2.303l-.47-.599s-1.63.972-2.801 1.728c-.307.198-.573.378-.777.517a3.273 3.273 0 0 0-1.516-.611c-1.507-.198-2.927.672-3.487 2.017a10.323 10.323 0 0 1-.695-1.078A10.92 10.92 0 0 1 .728 14.8a10.35 10.35 0 0 1-.2-1.212c-.164-1.653.103-3.258.629-4.754a12.95 12.95 0 0 1 1.087-2.288c.57-.968 1.248-1.872 2.069-2.656A11.013 11.013 0 0 1 11.808.797Zm-.147 3.257a3.838 3.838 0 0 0-3.82 3.82v2.36h-.94c-.751 0-1.377.625-1.377 1.377v3.8h1.46v-3.718h9.354v6.264H10.02v1.46h6.4c.751 0 1.377-.625 1.377-1.377v-6.43c0-.751-.626-1.377-1.377-1.377h-.94v-2.36a3.838 3.838 0 0 0-3.82-3.819zm0 1.46a2.371 2.371 0 0 1 2.36 2.36v2.36H9.3v-2.36a2.372 2.372 0 0 1 2.36-2.36zm10.141.392a1.253 1.253 0 0 1 1.296 1.434c-.049.319-.217.59-.453.78-.266.213-.61.318-.968.264a1.253 1.253 0 0 1-1.045-1.42 1.255 1.255 0 0 1 1.17-1.058zM5.384 17.425a2.02 2.02 0 0 1 1.917 1.298c.116.3.159.628.114.967a2.015 2.015 0 0 1-2.249 1.728 2.016 2.016 0 0 1-1.727-2.25 2.017 2.017 0 0 1 1.945-1.743z",
  ollama: "M16.361 10.26a.894.894 0 0 0-.558.47l-.072.148.001.207c0 .193.004.217.059.353.076.193.152.312.291.448.24.238.51.3.872.205a.86.86 0 0 0 .517-.436.752.752 0 0 0 .08-.498c-.064-.453-.33-.782-.724-.897a1.06 1.06 0 0 0-.466 0zm-9.203.005c-.305.096-.533.32-.65.639a1.187 1.187 0 0 0-.06.52c.057.309.31.59.598.667.362.095.632.033.872-.205.14-.136.215-.255.291-.448.055-.136.059-.16.059-.353l.001-.207-.072-.148a.894.894 0 0 0-.565-.472 1.02 1.02 0 0 0-.474.007Zm4.184 2c-.131.071-.223.25-.195.383.031.143.157.288.353.407.105.063.112.072.117.136.004.038-.01.146-.029.243-.02.094-.036.194-.036.222.002.074.07.195.143.253.064.052.076.054.255.059.164.005.198.001.264-.03.169-.082.212-.234.15-.525-.052-.243-.042-.28.087-.355.137-.08.281-.219.324-.314a.365.365 0 0 0-.175-.48.394.394 0 0 0-.181-.033c-.126 0-.207.03-.355.124l-.085.053-.053-.032c-.219-.13-.259-.145-.391-.143a.396.396 0 0 0-.193.032zm.39-2.195c-.373.036-.475.05-.654.086-.291.06-.68.195-.951.328-.94.46-1.589 1.226-1.787 2.114-.04.176-.045.234-.045.53 0 .294.005.357.043.524.264 1.16 1.332 2.017 2.714 2.173.3.033 1.596.033 1.896 0 1.11-.125 2.064-.727 2.493-1.571.114-.226.169-.372.22-.602.039-.167.044-.23.044-.523 0-.297-.005-.355-.045-.531-.288-1.29-1.539-2.304-3.072-2.497a6.873 6.873 0 0 0-.855-.031zm.645.937a3.283 3.283 0 0 1 1.44.514c.223.148.537.458.671.662.166.251.26.508.303.82.02.143.01.251-.043.482-.08.345-.332.705-.672.957a3.115 3.115 0 0 1-.689.348c-.382.122-.632.144-1.525.138-.582-.006-.686-.01-.853-.042-.57-.107-1.022-.334-1.35-.68-.264-.28-.385-.535-.45-.946-.03-.192.025-.509.137-.776.136-.326.488-.73.836-.963.403-.269.934-.46 1.422-.512.187-.02.586-.02.773-.002zm-5.503-11a1.653 1.653 0 0 0-.683.298C5.617.74 5.173 1.666 4.985 2.819c-.07.436-.119 1.04-.119 1.503 0 .544.064 1.24.155 1.721.02.107.031.202.023.208a8.12 8.12 0 0 1-.187.152 5.324 5.324 0 0 0-.949 1.02 5.49 5.49 0 0 0-.94 2.339 6.625 6.625 0 0 0-.023 1.357c.091.78.325 1.438.727 2.04l.13.195-.037.064c-.269.452-.498 1.105-.605 1.732-.084.496-.095.629-.095 1.294 0 .67.009.803.088 1.266.095.555.288 1.143.503 1.534.071.128.243.393.264.407.007.003-.014.067-.046.141a7.405 7.405 0 0 0-.548 1.873c-.062.417-.071.552-.071.991 0 .56.031.832.148 1.279L3.42 24h1.478l-.05-.091c-.297-.552-.325-1.575-.068-2.597.117-.472.25-.819.498-1.296l.148-.29v-.177c0-.165-.003-.184-.057-.293a.915.915 0 0 0-.194-.25 1.74 1.74 0 0 1-.385-.543c-.424-.92-.506-2.286-.208-3.451.124-.486.329-.918.544-1.154a.787.787 0 0 0 .223-.531c0-.195-.07-.355-.224-.522a3.136 3.136 0 0 1-.817-1.729c-.14-.96.114-2.005.69-2.834.563-.814 1.353-1.336 2.237-1.475.199-.033.57-.028.776.01.226.04.367.028.512-.041.179-.085.268-.19.374-.431.093-.215.165-.333.36-.576.234-.29.46-.489.822-.729.413-.27.884-.467 1.352-.561.17-.035.25-.04.569-.04.319 0 .398.005.569.04a4.07 4.07 0 0 1 1.914.997c.117.109.398.457.488.602.034.057.095.177.132.267.105.241.195.346.374.43.14.068.286.082.503.045.343-.058.607-.053.943.016 1.144.23 2.14 1.173 2.581 2.437.385 1.108.276 2.267-.296 3.153-.097.15-.193.27-.333.419-.301.322-.301.722-.001 1.053.493.539.801 1.866.708 3.036-.062.772-.26 1.463-.533 1.854a2.096 2.096 0 0 1-.224.258.916.916 0 0 0-.194.25c-.054.109-.057.128-.057.293v.178l.148.29c.248.476.38.823.498 1.295.253 1.008.231 2.01-.059 2.581a.845.845 0 0 0-.044.098c0 .006.329.009.732.009h.73l.02-.074.036-.134c.019-.076.057-.3.088-.516.029-.217.029-1.016 0-1.258-.11-.875-.295-1.57-.597-2.226-.032-.074-.053-.138-.046-.141.008-.005.057-.074.108-.152.376-.569.607-1.284.724-2.228.031-.26.031-1.378 0-1.628-.083-.645-.182-1.082-.348-1.525a6.083 6.083 0 0 0-.329-.7l-.038-.064.131-.194c.402-.604.636-1.262.727-2.04a6.625 6.625 0 0 0-.024-1.358 5.512 5.512 0 0 0-.939-2.339 5.325 5.325 0 0 0-.95-1.02 8.097 8.097 0 0 1-.186-.152.692.692 0 0 1 .023-.208c.208-1.087.201-2.443-.017-3.503-.19-.924-.535-1.658-.98-2.082-.354-.338-.716-.482-1.15-.455-.996.059-1.8 1.205-2.116 3.01a6.805 6.805 0 0 0-.097.726c0 .036-.007.066-.015.066a.96.96 0 0 1-.149-.078A4.857 4.857 0 0 0 12 3.03c-.832 0-1.687.243-2.456.698a.958.958 0 0 1-.148.078c-.008 0-.015-.03-.015-.066a6.71 6.71 0 0 0-.097-.725C8.997 1.392 8.337.319 7.46.048a2.096 2.096 0 0 0-.585-.041Zm.293 1.402c.248.197.523.759.682 1.388.03.113.06.244.069.292.007.047.026.152.041.233.067.365.098.76.102 1.24l.002.475-.12.175-.118.178h-.278c-.324 0-.646.041-.954.124l-.238.06c-.033.007-.038-.003-.057-.144a8.438 8.438 0 0 1 .016-2.323c.124-.788.413-1.501.696-1.711.067-.05.079-.049.157.013zm9.825-.012c.17.126.358.46.498.888.28.854.36 2.028.212 3.145-.019.14-.024.151-.057.144l-.238-.06a3.693 3.693 0 0 0-.954-.124h-.278l-.119-.178-.119-.175.002-.474c.004-.669.066-1.19.214-1.772.157-.623.434-1.185.68-1.382.078-.062.09-.063.159-.012z"
};

function brandIcon(path, fill) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="${fill}" d="${path}"/></svg>`;
}

export const SKILL_CATEGORIES = {
  java: {
    tr: "Kurumsal Backend",
    en: "Enterprise Backend"
  },
  springboot: {
    tr: "REST API & Güvenlik",
    en: "REST APIs & Security"
  },
  kotlin: {
    tr: "Android & NLP Klavye",
    en: "Android & NLP Keyboard"
  },
  python: {
    tr: "FastAPI & Görüntü İşleme",
    en: "FastAPI & Computer Vision"
  },
  postgresql: {
    tr: "İlişkisel Veritabanı · Flyway",
    en: "Relational Database · Flyway"
  },
  mysql: {
    tr: "İlişkisel Veritabanı",
    en: "Relational Database"
  },
  docker: {
    tr: "Konteyner & Compose",
    en: "Containers & Compose"
  },
  caddy: {
    tr: "Ters Vekil & Otomatik HTTPS",
    en: "Reverse Proxy & Auto HTTPS"
  },
  ollama: {
    tr: "Yerel LLM Çıkarımı",
    en: "Local LLM Inference"
  }
};

const GITHUB = 'https://github.com/rusenorcun/';

const SKILLS = [
  {
    id: "java",
    name: "Java",
    icon: { path: ICON_PATHS.openjdk, fill: "#E76F00" },
    filename: "OcrService.java",
    repo: "production-tracker-ocr",
    codeLines: [
      `package com.isdemir.tracker.service;`,
      ``,
      `// Slab görüntüsünü Python OCR mikroservisine ileten istemci katmanı`,
      `@Service`,
      `@RequiredArgsConstructor`,
      `@Slf4j`,
      `public class OcrService {`,
      `    private static final int MAX_RETRIES = 2;`,
      `    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(18);`,
      ``,
      `    private final WebClient pythonClient;`,
      `    private final SlabRecordRepository recordRepository;`,
      ``,
      `    public OcrApiResponse recognize(MultipartFile file, String lineCode) {`,
      `        // Boş veya desteklenmeyen dosyaları servise göndermeden önce reddet`,
      `        if (file == null || file.isEmpty()) {`,
      `            throw new IllegalArgumentException("Görüntü dosyası boş olamaz");`,
      `        }`,
      ``,
      `        MultipartBodyBuilder mb = new MultipartBodyBuilder();`,
      `        mb.part("file", file.getResource())`,
      `          .filename(file.getOriginalFilename());`,
      `        mb.part("line_code", lineCode);`,
      ``,
      `        OcrApiResponse response = pythonClient.post()`,
      `                .uri("/process")`,
      `                .contentType(MediaType.MULTIPART_FORM_DATA)`,
      `                .body(BodyInserters.fromMultipartData(mb.build()))`,
      `                .retrieve()`,
      `                .onStatus(HttpStatusCode::isError, res ->`,
      `                    res.createException().map(OcrRemoteException::new))`,
      `                .bodyToMono(OcrApiResponse.class)`,
      `                .retry(MAX_RETRIES)`,
      `                .timeout(REQUEST_TIMEOUT)`,
      `                .block();`,
      ``,
      `        // Okunan slab numarasını ve güven skorunu MySQL'e kaydet`,
      `        if (response != null && response.confidence() >= 0.72) {`,
      `            log.info("Slab okundu: {} ({}%)", response.slabId(), Math.round(response.confidence() * 100));`,
      `            recordRepository.save(SlabRecord.from(response, lineCode));`,
      `        }`,
      `        return response;`,
      `    }`,
      `}`
    ]
  },
  {
    id: "springboot",
    name: "Spring Boot",
    icon: { path: ICON_PATHS.springboot, fill: "#6DB33F" },
    filename: "BookApiController.java",
    repo: "kitap",
    codeLines: [
      `package com.kitapla.api.controller;`,
      ``,
      `// Kitapla mobil ve web istemcilerinin konuştuğu REST API uçları`,
      `@RestController`,
      `@RequestMapping("/api/v1/books")`,
      `@RequiredArgsConstructor`,
      `public class BookApiController {`,
      `    private final BookService bookService;`,
      `    private final OpenGraphService openGraphService;`,
      `    private final DonationRepository donationRepository;`,
      ``,
      `    // Arama sorgusuna ve kampüs filtresine göre kitap listesi döner`,
      `    @GetMapping`,
      `    public ResponseEntity<List<BookDto>> searchBooks(`,
      `            @RequestParam(required = false) String q,`,
      `            @RequestParam(defaultValue = "20") int limit) {`,
      `        int safeLimit = Math.min(Math.max(limit, 1), 50);`,
      `        List<Book> books = bookService.search(q, safeLimit);`,
      `        List<BookDto> dtos = books.stream()`,
      `                .map(ApiDtoMapper::toBookDto)`,
      `                .toList();`,
      `        return ResponseEntity.ok(dtos);`,
      `    }`,
      ``,
      `    // Verilen satış bağlantısından OpenGraph kapak ve başlık bilgisini çeker`,
      `    @PostMapping("/preview")`,
      `    public ResponseEntity<BookMetadataDto> previewBook(@Valid @RequestBody PreviewBody body) {`,
      `        BookMetadata meta = openGraphService.fetch(body.purchaseLink());`,
      `        boolean found = meta != null && (meta.title() != null || meta.imageUrl() != null);`,
      `        return ResponseEntity.ok(ApiDtoMapper.toBookMetadataDto(meta, found));`,
      `    }`,
      ``,
      `    // Belirli bir kitabın aktif bağış kayıtlarını döndürür`,
      `    @GetMapping("/{id}/donations")`,
      `    public ResponseEntity<List<DonationDto>> listDonations(@PathVariable Long id) {`,
      `        List<DonationDto> items = donationRepository.findActiveByBookId(id).stream()`,
      `                .map(ApiDtoMapper::toDonationDto)`,
      `                .toList();`,
      `        return ResponseEntity.ok(items);`,
      `    }`,
      `}`
    ]
  },
  {
    id: "kotlin",
    name: "Kotlin",
    icon: { path: ICON_PATHS.kotlin, fill: "#7F52FF" },
    filename: "SuffixPredictor.kt",
    repo: "TurkishIME",
    codeLines: [
      `package com.turkishime.nlp`,
      ``,
      `// Sondan eklemeli Türkçe için kök ve tür bazlı ek öneri motoru`,
      `class SuffixPredictor(private val lm: BigramScorer) {`,
      `    private val validPos = setOf("isim", "fiil", "sifat", "zarf")`,
      ``,
      `    fun suggest(`,
      `        root: String,`,
      `        pos: String,`,
      `        topK: Int = 25,`,
      `        prefix: String = "",`,
      `        prevWord: String = ""`,
      `    ): List<SuffixSuggestion> {`,
      `        val realPos  = if (pos in validPos) pos else "isim"`,
      `        val forms    = TurkishMorphology.generateForms(root, realPos)`,
      `        val priority = if (realPos == "fiil") FIIL_PRIORITY else ISIM_PRIORITY`,
      ``,
      `        val seen    = mutableSetOf<String>()`,
      `        val results = mutableListOf<SuffixSuggestion>()`,
      ``,
      `        // Önce en sık kullanılan ek dizilerini gez ve önek filtresi uygula`,
      `        for (sid in priority) {`,
      `            val form = forms[sid] ?: continue`,
      `            if (form in seen) continue`,
      `            if (prefix.isNotEmpty() && !form.startsWith(prefix)) continue`,
      ``,
      `            // Önceki kelime biliniyorsa bağlam skorunu ağırlıklandır`,
      `            val score = lm.score(prevWord, form) * posWeight(realPos, sid)`,
      `            seen += form`,
      `            results += SuffixSuggestion(form, sid, realPos, score)`,
      `            if (results.size >= topK * 2) break`,
      `        }`,
      ``,
      `        // Skor sırasına göre en güçlü ilk topK öneriyi döndür`,
      `        return results.sortedByDescending { it.score }.take(topK)`,
      `    }`,
      ``,
      `    private fun posWeight(pos: String, suffixId: String): Double {`,
      `        return if (pos == "fiil" && suffixId.startsWith("ZAMAN_")) 1.25 else 1.0`,
      `    }`,
      `}`
    ]
  },
  {
    id: "python",
    name: "Python",
    icon: { path: ICON_PATHS.python, fill: "#3776AB", fillDark: "#5B9BD5" },
    filename: "ocr/server.py",
    repo: "production-tracker-ocr",
    codeLines: [
      `# İsdemir üretim hattı YOLOv8s + OCR FastAPI servisi`,
      `from pathlib import Path`,
      `import time`,
      `import uuid`,
      `from fastapi import Depends, FastAPI, File, HTTPException, UploadFile`,
      ``,
      `app = FastAPI(title="Slab OCR Service", version="1.0.0")`,
      `ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}`,
      `OUTPUT_ROOT = Path("/var/data/ocr_jobs")`,
      ``,
      `@app.get("/health")`,
      `async def health_check():`,
      `    return {"status": "ok", "model": "yolov8s-slab-v3"}`,
      ``,
      `@app.post("/process")`,
      `async def process_image(`,
      `    file: UploadFile = File(...),`,
      `    line_code: str = "HOT_STRIP_1",`,
      `    api_key: str = Depends(get_api_key) if API_TOKEN else None,`,
      `):`,
      `    # Yalnızca desteklenen görsel türlerini kabul et`,
      `    if file.content_type not in ALLOWED_TYPES:`,
      `        raise HTTPException(status_code=415, detail="Desteklenmeyen dosya tipi")`,
      ``,
      `    job_id = f"{int(time.time())}_{uuid.uuid4().hex[:8]}"`,
      `    job_dir = OUTPUT_ROOT / job_id`,
      `    job_dir.mkdir(parents=True, exist_ok=True)`,
      ``,
      `    in_path = job_dir / file.filename`,
      `    payload = await file.read()`,
      `    with in_path.open("wb") as f:`,
      `        f.write(payload)`,
      ``,
      `    # YOLOv8s tespit + metin okuma hattını çalıştır`,
      `    csv_path, rows = run_single(str(in_path), output_dir=str(job_dir), csv_name="results.csv")`,
      `    results = csv_to_json(Path(csv_path))`,
      `    best = max(results, key=lambda r: r.get("confidence", 0.0), default={})`,
      `    return {"job_id": job_id, "line_code": line_code, "count": len(rows), "best": best}`
    ]
  },
  {
    id: "postgresql",
    name: "PostgreSQL",
    icon: { path: ICON_PATHS.postgresql, fill: "#4169E1", fillDark: "#6A8BEA" },
    filename: "V1__init_schema.sql",
    repo: "kitap",
    codeLines: [
      `-- Kitapla ilişkisel şeması (Flyway V1 migrasyonu)`,
      `CREATE TABLE donations (`,
      `    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,`,
      `    donor_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,`,
      `    book_id BIGINT NOT NULL REFERENCES books(id),`,
      `    description VARCHAR(500),`,
      `    quantity INTEGER NOT NULL CHECK (quantity > 0),`,
      `    source VARCHAR(255) NOT NULL DEFAULT 'PURCHASE',`,
      `    target_level VARCHAR(255) NOT NULL DEFAULT 'HEPSI',`,
      `    status VARCHAR(255) NOT NULL DEFAULT 'OPEN',`,
      `    preferred_point_id BIGINT REFERENCES pickup_points(id),`,
      `    preferred_point_note VARCHAR(300),`,
      `    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,`,
      `    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP`,
      `);`,
      ``,
      `-- Açık bağışları hızlı listelemek için kısmi indeks`,
      `CREATE INDEX idx_donations_open_book`,
      `    ON donations (book_id, created_at DESC)`,
      `    WHERE status = 'OPEN';`,
      ``,
      `-- Kampüs teslim noktaları`,
      `CREATE TABLE pickup_points (`,
      `    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,`,
      `    name VARCHAR(120) NOT NULL,`,
      `    campus VARCHAR(120) NOT NULL,`,
      `    city VARCHAR(80) NOT NULL,`,
      `    active BOOLEAN NOT NULL DEFAULT TRUE`,
      `);`,
      ``,
      `-- Bağış teslim talepleri`,
      `CREATE TABLE donation_requests (`,
      `    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,`,
      `    donation_id BIGINT NOT NULL REFERENCES donations(id) ON DELETE CASCADE,`,
      `    requester_id BIGINT NOT NULL REFERENCES users(id),`,
      `    status VARCHAR(40) NOT NULL DEFAULT 'PENDING',`,
      `    note VARCHAR(300),`,
      `    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP`,
      `);`
    ]
  },
  {
    id: "mysql",
    name: "MySQL",
    icon: { path: ICON_PATHS.mysql, fill: "#4479A1", fillDark: "#6A9BC3" },
    filename: "ddl.sql",
    repo: "production-tracker-ocr",
    codeLines: [
      `-- İsdemir üretim takip veritabanı tabloları`,
      `CREATE TABLE products (`,
      `  product_id   INT PRIMARY KEY AUTO_INCREMENT,`,
      `  slab_code    VARCHAR(64) NOT NULL,`,
      `  provider     VARCHAR(255),`,
      `  product_type VARCHAR(255),`,
      `  material     VARCHAR(255),`,
      `  confidence   DECIMAL(5, 2) DEFAULT 0.00,`,
      `  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,`,
      `  status       VARCHAR(64) NOT NULL DEFAULT 'PENDING',`,
      `  UNIQUE KEY uk_products_slab_code (slab_code)`,
      `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,
      ``,
      `-- Soğuk haddelenmiş rulo detay tablosu (1-1 ilişki)`,
      `CREATE TABLE cold_coil (`,
      `  product_id  INT PRIMARY KEY,`,
      `  yield_str   INT,`,
      `  elongation  INT,`,
      `  thickness   DECIMAL(6, 2),`,
      `  CONSTRAINT fk_cold_coil_product`,
      `    FOREIGN KEY (product_id) REFERENCES products(product_id)`,
      `    ON DELETE CASCADE ON UPDATE CASCADE`,
      `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,
      ``,
      `-- Operatör ve rol denetim kayıtları`,
      `CREATE TABLE audit_logs (`,
      `  log_id     BIGINT PRIMARY KEY AUTO_INCREMENT,`,
      `  product_id INT NOT NULL,`,
      `  actor_name VARCHAR(120) NOT NULL,`,
      `  actor_role VARCHAR(32) NOT NULL,`,
      `  action     VARCHAR(80) NOT NULL,`,
      `  logged_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,`,
      `  CONSTRAINT fk_audit_product`,
      `    FOREIGN KEY (product_id) REFERENCES products(product_id)`,
      `    ON DELETE CASCADE`,
      `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
    ]
  },
  {
    id: "docker",
    name: "Docker",
    icon: { path: ICON_PATHS.docker, fill: "#2496ED" },
    filename: "docker-compose.yml",
    repo: "kitap",
    codeLines: [
      `# Kitapla canlı konteyner yığını`,
      `services:`,
      `  postgres:`,
      `    image: postgres:16-alpine`,
      `    container_name: kitapla-db`,
      `    restart: unless-stopped`,
      `    volumes:`,
      `      - kitapla_pgdata:/var/lib/postgresql/data`,
      `    environment:`,
      `      POSTGRES_DB: \${KITAPLA_DB_NAME:-kitapla}`,
      `      POSTGRES_USER: \${POSTGRES_USER}`,
      `      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD}`,
      `    healthcheck:`,
      `      test: ["CMD-SHELL", "pg_isready -U \${POSTGRES_USER} -d \${POSTGRES_DB}"]`,
      `      interval: 10s`,
      `      timeout: 5s`,
      `      retries: 5`,
      ``,
      `  kitapla:`,
      `    build: ./kitapla`,
      `    container_name: kitapla`,
      `    restart: unless-stopped`,
      `    # Veritabanı sağlıklı olmadan uygulamayı başlatma`,
      `    depends_on:`,
      `      postgres:`,
      `        condition: service_healthy`,
      `    environment:`,
      `      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/\${KITAPLA_DB_NAME:-kitapla}`,
      `      SPRING_FLYWAY_ENABLED: "true"`,
      `      SPRING_JPA_HIBERNATE_DDL_AUTO: validate`,
      `    ports:`,
      `      - "127.0.0.1:8080:8080"`,
      `    networks:`,
      `      - internal`,
      ``,
      `volumes:`,
      `  kitapla_pgdata:`,
      ``,
      `networks:`,
      `  internal:`,
      `    driver: bridge`
    ]
  },
  {
    id: "caddy",
    name: "Caddy",
    icon: { path: ICON_PATHS.caddy, fill: "#1F88C0", fillDark: "#4AA6D6" },
    filename: "Caddyfile",
    repo: null,
    codeLines: [
      `# Kitapla ters vekil ve otomatik HTTPS yapılandırması`,
      `kitap.rorcun.com {`,
      `  encode zstd gzip`,
      ``,
      `  # Güvenlik başlıkları`,
      `  header {`,
      `    Strict-Transport-Security "max-age=31536000; includeSubDomains"`,
      `    X-Content-Type-Options "nosniff"`,
      `    X-Frame-Options "SAMEORIGIN"`,
      `    Referrer-Policy "strict-origin-when-cross-origin"`,
      `  }`,
      ``,
      `  # Otomatik tarama isteklerini doğrudan 404 ile kes`,
      `  @scanners path /wp-admin* /wp-login* /.env* /.git* /phpmyadmin*`,
      `  handle @scanners {`,
      `    respond 404`,
      `  }`,
      ``,
      `  # Uygulama konteynerine ters vekil`,
      `  handle {`,
      `    reverse_proxy 127.0.0.1:8080 {`,
      `      header_up X-Real-IP {remote_host}`,
      `      health_uri /actuator/health`,
      `      health_interval 30s`,
      `    }`,
      `  }`,
      ``,
      `  # Bakım / kesinti durumunda statik sayfa göster`,
      `  handle_errors 502 503 504 {`,
      `    rewrite * /index.html`,
      `    file_server {`,
      `      status 503`,
      `    }`,
      `  }`,
      ``,
      `  log {`,
      `    output file /var/log/caddy/kitap.log`,
      `    format json`,
      `  }`,
      `}`
    ]
  },
  {
    id: "ollama",
    name: "Ollama",
    icon: { path: ICON_PATHS.ollama, fill: "#211E26", fillDark: "#EDE9E3" },
    filename: "server/chat.py",
    repo: "LocalAgentApi-WebU",
    codeLines: [
      `# Yerel GPU üzerinde Ollama SSE akışlı çıkarım istemcisi`,
      `import json`,
      `from collections.abc import AsyncIterator`,
      `import httpx`,
      ``,
      `async def stream_chat(`,
      `    model_name: str,`,
      `    messages: list[dict],`,
      `    options: dict | None = None,`,
      `) -> AsyncIterator[str]:`,
      `    payload = {`,
      `        "model": model_name,`,
      `        "messages": messages,`,
      `        "stream": True,`,
      `        "options": options or {"temperature": 0.4},`,
      `        "keep_alive": config.KEEP_ALIVE,`,
      `    }`,
      ``,
      `    url = f"{config.OLLAMA_HOST}/api/chat"`,
      `    timeout = httpx.Timeout(connect=10.0, read=600.0, write=30.0, pool=10.0)`,
      ``,
      `    # Uzun bağlam yanıtlarında kopma olmaması için streaming oturum aç`,
      `    async with httpx.AsyncClient(timeout=timeout) as client:`,
      `        async with client.stream("POST", url, json=payload) as resp:`,
      `            if resp.status_code >= 400:`,
      `                body = await resp.aread()`,
      `                raise OllamaError(f"HTTP {resp.status_code}: {body.decode()}")`,
      ``,
      `            async for line in resp.aiter_lines():`,
      `                raw = line.strip()`,
      `                if not raw:`,
      `                    continue`,
      `                chunk = json.loads(raw)`,
      `                if "error" in chunk:`,
      `                    raise OllamaError(str(chunk["error"]))`,
      ``,
      `                token = chunk.get("message", {}).get("content", "")`,
      `                if token:`,
      `                    yield token`,
      `                if chunk.get("done"):`,
      `                    break`
    ]
  }
];

export const SKILLS_CONFIG = SKILLS.map(skill => ({
  ...skill,
  repoUrl: skill.repo ? GITHUB + skill.repo : null,
  badge: skill.repo ? `rusenorcun/${skill.repo}` : 'rorcun.com',
  iconSvg: brandIcon(skill.icon.path, skill.icon.fill),
  iconSvgDark: brandIcon(skill.icon.path, skill.icon.fillDark || skill.icon.fill)
}));

export function renderSkillStacksGrid(containerId, globeInstance) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // Ensure list layout classes
  container.className = 'skills-stacks-list';
  container.innerHTML = '';

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // Shared VS Code Dark+ Syntax Colorizer
  function colorize(text) {
    if (!text) return '';
    return highlightCodeLine(text);
  }

  // Reusable Skill Code Preview Modal
  let modalOverlay = document.getElementById('skill-modal-overlay');
  if (!modalOverlay) {
    modalOverlay = document.createElement('div');
    modalOverlay.id = 'skill-modal-overlay';
    modalOverlay.className = 'skill-modal-overlay';
    modalOverlay.setAttribute('role', 'dialog');
    modalOverlay.setAttribute('aria-modal', 'true');
    modalOverlay.setAttribute('aria-label', 'Kod Önizlemesi / Code Preview');
    modalOverlay.innerHTML = `
      <div class="skill-modal-dialog">
        <div class="skill-code-header">
          <div class="skill-code-header-left">
            <div class="skill-code-dots">
              <span class="dot-r"></span>
              <span class="dot-y"></span>
              <span class="dot-g"></span>
            </div>
            <span class="skill-code-filename" id="skill-modal-filename"></span>
          </div>
          <button class="skill-modal-close" id="skill-modal-close" aria-label="Kapat / Close">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="skill-code-body">
          <pre class="skill-code-pre"><code class="skill-typed-code" id="skill-modal-code"></code><span class="terminal-green-cursor active"></span></pre>
        </div>
        <div class="skill-expanded-footer">
          <span class="skill-runtime-note">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
            <span id="skill-modal-note"></span>
          </span>
          <a class="skill-github-badge" id="skill-modal-badge" target="_blank" rel="noopener noreferrer">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"/></svg>
            <span id="skill-modal-badge-text"></span>
          </a>
        </div>
      </div>
    `;
    document.body.appendChild(modalOverlay);

    const closeBtn = modalOverlay.querySelector('#skill-modal-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', closeModal);
    }
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) {
        closeModal();
      }
    });
  }

  let modalTimer = null;
  function closeModal() {
    if (modalTimer) {
      clearInterval(modalTimer);
      modalTimer = null;
    }
    if (modalOverlay) {
      modalOverlay.classList.remove('active');
    }
    document.body.style.overflow = '';
  }

  function openModal(skill) {
    if (!modalOverlay) return;
    if (modalTimer) {
      clearInterval(modalTimer);
      modalTimer = null;
    }

    const filenameEl = modalOverlay.querySelector('#skill-modal-filename');
    const codeEl = modalOverlay.querySelector('#skill-modal-code');
    const badgeEl = modalOverlay.querySelector('#skill-modal-badge');
    const badgeTextEl = modalOverlay.querySelector('#skill-modal-badge-text');
    const noteEl = modalOverlay.querySelector('#skill-modal-note');

    if (filenameEl) filenameEl.textContent = skill.filename;
    if (badgeTextEl) badgeTextEl.textContent = skill.badge;
    if (noteEl) noteEl.textContent = t('skills.codeNote');
    if (badgeEl) {
      if (skill.repoUrl) {
        badgeEl.href = skill.repoUrl;
      } else {
        badgeEl.removeAttribute('href');
      }
    }
    if (codeEl) codeEl.innerHTML = '';

    modalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';

    // Typewriter terminal animation
    const fullText = skill.codeLines.join('\n');
    let charIndex = 0;
    modalTimer = setInterval(() => {
      if (charIndex <= fullText.length) {
        if (codeEl) codeEl.innerHTML = colorize(fullText.slice(0, charIndex));
        charIndex += 3;
      } else {
        if (codeEl) codeEl.innerHTML = colorize(fullText);
        clearInterval(modalTimer);
        modalTimer = null;
      }
    }, 12);
  }

  // Close modal on Escape
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay && modalOverlay.classList.contains('active')) {
      closeModal();
    }
  });

  function getCategoryText(skillId, lang = null) {
    const l = lang || (typeof getLanguage === 'function' ? getLanguage() : 'tr');
    return SKILL_CATEGORIES[skillId]?.[l] || SKILL_CATEGORIES[skillId]?.tr || '';
  }

  // Render the skills as a vertical list
  SKILLS_CONFIG.forEach(skill => {
    const item = document.createElement('div');
    item.className = 'skill-list-item';
    item.setAttribute('data-skill-id', skill.id);
    item.setAttribute('role', 'button');
    item.setAttribute('tabindex', '0');

    const catText = getCategoryText(skill.id);

    // List Layout: Texts on the Right (Right-aligned, icons removed)
    item.innerHTML = `
      <div class="skill-list-info">
        <div class="skill-list-name">${skill.name}</div>
        <div class="skill-list-meta">
          <span class="skill-list-category" data-cat-id="${skill.id}">${catText}</span>
          <span class="skill-list-dot">·</span>
          <span class="skill-list-badge">${skill.badge}</span>
        </div>
      </div>
    `;

    // Hover: Highlight row and synchronize 3D Globe
    item.addEventListener('mouseenter', () => {
      item.classList.add('active');
      if (globeInstance) {
        globeInstance.focusSkill(skill.id);
      }
    });

    item.addEventListener('mouseleave', () => {
      item.classList.remove('active');
      if (globeInstance) {
        globeInstance.unfocusSkill();
      }
    });

    // Click or Keyboard Enter to open code modal preview
    item.addEventListener('click', () => {
      openModal(skill);
    });

    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openModal(skill);
      }
    });

    container.appendChild(item);
  });

  // Handle dynamic language switching (TR / EN)
  document.addEventListener('languageChanged', (e) => {
    const lang = e.detail?.lang || 'tr';
    const catSpans = container.querySelectorAll('.skill-list-category');
    catSpans.forEach(span => {
      const skillId = span.getAttribute('data-cat-id');
      if (skillId) {
        span.textContent = getCategoryText(skillId, lang);
      }
    });
  });
}
