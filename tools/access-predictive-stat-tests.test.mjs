// Statistical lab tests: every number is compared with a scipy 1.18 reference computed on the same fixed inputs
// (the literals in REF below). Where scipy has no equivalent (Hodges-Lehmann CIs, Dunn, Welch ANOVA) the reference
// is an independent brute-force or textbook-formula implementation in Python. Tolerance is 1e-6 unless noted.
import assert from "node:assert/strict";
import test from "node:test";
import { demoClass } from "../access-teacher/predictive/demo.js";
import {
  kendallTau,
  pearson,
  simpleOLS,
  spearman,
} from "../access-teacher/predictive/stat-assoc.js";
import { pairChoices } from "../access-teacher/predictive/stat-data.js";
import { runQuestion } from "../access-teacher/predictive/stat-questions.js";
import {
  dunn,
  friedman,
  kruskalWallis,
  mannWhitney,
  wilcoxonSignedRank,
} from "../access-teacher/predictive/stat-rank.js";
import {
  bcaLevels,
  bootstrapCI,
  permutationTest,
} from "../access-teacher/predictive/stat-resample.js";
import {
  benjaminiHochberg,
  holm,
  minDetectableEffect,
  pairedEffect,
  pairedT,
  shapiroWilk,
  skewKurtosis,
  tPower,
  twoByTwo,
  twoSampleEffect,
  welchAnova,
  welchPairwise,
  welchT,
} from "../access-teacher/predictive/stat-tests.js";

const REF = {
  inputs: {
    X: [412, 398, 455, 430, 377, 441, 420, 465, 389, 402],
    Y: [388, 401, 430, 415, 360, 425, 399, 447, 372, 395, 410],
    D: [12, -5, 23, 8, 15, 3, 19, -2, 11, 7],
  },
  welch: {
    t: 1.2675662770214549,
    p: 0.2210256174156287,
    df: 18.091491207656176,
    ci: [-9.90641544405318, 40.07005180768951],
    diff: 15.081818181818164,
  },
  paired: {
    t: 3.256236014688535,
    p: 0.00989813723705474,
    df: 9.0,
    ci: [2.7780902586286524, 15.421909741371348],
  },
  twoEffect: {
    d: 0.5573090959205126,
    g: 0.534966770952956,
    J: 0.9599103529242538,
    ciD: [-0.32395143674098886, 1.424583945536464],
    ciG: [-0.31096433797236167, 1.367472877930133],
  },
  pairedEffect: {
    dz: 1.0297122405485268,
    gz: 0.9410281624087518,
    ciDz: [0.23508096980074283, 1.788915060342131],
  },
  skewkurt: { skew: 0.18561533328837354, kurt: -0.4177237813152139 },
  shapiro: {
    n3: { x: [1.0, 2.5, 2.6], W: 0.7966804979253114, p: 0.10659798663498876 },
    n5: { x: [2.1, 3.4, 3.9, 4.2, 9.0], W: 0.8254946626968018, p: 0.1286438771909431 },
    n8: {
      x: [412, 398, 455, 430, 377, 441, 420, 465],
      W: 0.9848228797983971,
      p: 0.9827422219859808,
    },
    n10: {
      x: [412, 398, 455, 430, 377, 441, 420, 465, 389, 402],
      W: 0.9723681891234586,
      p: 0.9118916510949059,
    },
    n21: {
      x: [
        412, 398, 455, 430, 377, 441, 420, 465, 389, 402, 388, 401, 430, 415, 360, 425, 399, 447,
        372, 395, 410,
      ],
      W: 0.9867828753435895,
      p: 0.9886710076311719,
    },
    n30: {
      x: [
        12.414, 9.074, 17.305, 25.849, 39.711, 21.452, 14.417, 12.543, 31.477, 53.564, 23.657,
        9.583, 11.303, 52.458, 22.686, 7.104, 19.102, 9.995, 13.769, 14.987, 13.092, 27.995, 19.339,
        14.102, 25.682, 33.046, 7.495, 17.218, 11.151, 18.104,
      ],
      W: 0.8479487073200546,
      p: 0.0005618198941811497,
    },
  },
  welchAnova: {
    groups: [
      [412, 398, 455, 430, 377],
      [441, 420, 465, 389, 402, 440],
      [350, 372, 390, 361, 410, 395, 380],
    ],
    F: 6.07387151918657,
    df1: 2,
    df2: 8.656823149649917,
    p: 0.02247710410988822,
    eta2: 0.4310635168053332,
  },
  welchPairwise: {
    p: [0.5212294565284352, 0.061578562998673016, 0.008313279282354261],
    holm: [0.5212294565284352, 0.12315712599734603, 0.024939837847062784],
  },
  kruskal: {
    H: 7.4481203007518815,
    p: 0.024135773768284668,
    eps2: 0.4381247235736401,
    eta2H: 0.3632080200501254,
  },
  kruskalTies: {
    groups: [
      [1, 2, 2, 3],
      [2, 3, 3, 4, 5],
      [5, 5, 6, 7, 7, 8],
    ],
    H: 10.888604509445464,
    p: 0.004320853811417808,
    eps2: 0.7777574649603903,
    eta2H: 0.7407170424537887,
  },
  dunn: {
    z: [-1.1298580979715547, -3.1837299668993366, -2.142184287259287],
    p: [0.258536022688318, 0.0014539057386579696, 0.03217865539998688],
    holm: [0.258536022688318, 0.004361717215973908, 0.06435731079997375],
    bh: [0.258536022688318, 0.004361717215973908, 0.048267983099980316],
  },
  mwExact: {
    a: [3.1, 4.5, 2.2, 5.9, 6.1],
    b: [1.2, 2.9, 3.3, 0.8, 2.0, 4.0],
    U1: 25.0,
    p: 0.08225108225108226,
    shift: 2.0,
    ci: [-0.6999999999999997, 4.7],
    conf: 0.9696969696969697,
    rb: 0.6666666666666667,
  },
  mwTies: {
    a: [1, 2, 2, 3, 4, 5],
    b: [2, 3, 3, 4, 6, 7, 8],
    U1: 10.5,
    p: 0.14801830727232676,
    rb: -0.5,
    shift: -2.0,
  },
  mwLarge: {
    a: [
      461.23, 323.33, 412.54, 382.97, 386.42, 393.53, 339.4, 393.04, 374.04, 499.69, 406.77, 389.42,
      391.56, 379.96,
    ],
    b: [
      360.45, 374.76, 429.91, 399.77, 330.76, 379.84, 361.3, 384.46, 331.75, 387.25, 387.06, 427.27,
      389.5, 395.32, 335.21, 447.58,
    ],
    U1: 131.0,
    p: 0.44186056052987843,
    pExact: 0.44754742683697707,
  },
  wsrExact: {
    d: [1.5, -0.5, 2.2, 3.1, -1.1, 0.7, 4.0, 2.9],
    W: 4.0,
    p: 0.0546875,
    pseudo: 1.625,
    ci: [-0.20000000000000007, 3.1],
    conf: 0.9609375,
    rb: 0.7777777777777778,
    wPlus: 32.0,
  },
  wsrTies: {
    d: [1, -1, 2, 2, 3, -3, 4, 0, 5, 6],
    W: 7.0,
    p: 0.07479137758694414,
    wPlus: 38.0,
    n: 9,
    zeros: 1,
    pseudo: 2.0,
  },
  pearson: {
    x: [312, 330, 345, 360, 371, 388, 402, 415, 429, 441, 452],
    y: [301, 350, 340, 372, 360, 401, 395, 430, 418, 455, 447],
    r: 0.9661777011367503,
    p: 1.341722722343769e-6,
    ci: [0.8712901258277312, 0.991432471509184],
  },
  spearman: {
    rho: 0.9545454545454546,
    p: 4.98889873994976e-6,
    ci: [0.7796870464657929, 0.9913003163937425],
  },
  kendall: { tau: 0.8181818181818182, p: 0.00013227513227513228 },
  kendallTies: {
    x: [1, 2, 2, 3, 4, 4, 5, 6, 7, 7, 8, 9],
    y: [2, 1, 3, 3, 5, 4, 4, 7, 6, 8, 8, 9],
    tau: 0.8571428571428571,
    p: 0.0001733093511107858,
  },
  spearmanTies: { rho: 0.9522968197879859, p: 1.7953182523106044e-6 },
  ols: {
    slope: 1.0032604931284685,
    seSlope: 0.08925825468461153,
    intercept: 0.9235642426954769,
    seInt: 34.67113208580513,
    pSlope: 1.3417227223437872e-6,
    r2: 0.9334993501738953,
    slopeCI: [0.8013442929548081, 1.2051766933021288],
    intCI: [-77.50798554753126, 79.35511403292222],
    sigma: 13.09540859445036,
    adjR2: 0.9261103890821059,
    leverage: [
      0.34468733898147597, 0.23612812217557633, 0.16865872097443058, 0.12209533141307644,
      0.1012357775769287, 0.09111219981923561, 0.1029378225649763, 0.13022544705077294,
      0.17717316935136357, 0.2319089089173633, 0.29383716117479053,
    ],
    stud: [
      -1.2207284629499986, 1.572731565869099, -0.5903151567676498, 0.8070660110876778,
      -1.0578616041260167, 0.8659769172748334, -0.7445139320492838, 1.0417857845961502,
      -1.1215185162110184, 1.0140836214969713, -0.6722056643393491,
    ],
    cook: [
      0.39190871257163407, 0.38230185300394204, 0.03534820214748041, 0.045293910679111676,
      0.06302545071618199, 0.037587972004049494, 0.031803000342541334, 0.08124862466131147,
      0.13541675733858335, 0.1552466530570576, 0.09401046479248257,
    ],
    at400: {
      fit: 402.22776149408287,
      mean: [392.85362138214373, 411.601901606022],
      pred: [371.156097297449, 433.29942569071676],
    },
  },
  permPaired: { d: [2, -1, 3, 4, 1, -2, 5, 3], p: 0.09375, obs: 1.875 },
  permTwo: {
    a: [5.1, 6.2, 7.3, 4.8, 6.6],
    b: [4.1, 3.9, 5.2, 4.4, 3.8, 5.0],
    p: 0.021645021645021644,
    obs: 1.5999999999999996,
  },
  bca: {
    boots: [
      8.3943, 10.4857, 6.6873, 11.3122, 12.2869, 9.0948, 10.861, 10.5019, 9.2113, 8.2752, 5.9349,
      12.8208, 9.9047, 15.0447, 11.6524, 10.5556, 8.6851, 12.7849, 8.9874, 13.1399, 9.2033, 10.3719,
      6.9547, 14.6865, 9.8119, 9.2298, 11.6217, 8.2173, 11.5352, 7.6575, 11.0905, 7.9117, 6.3259,
      8.8125, 7.0722, 11.1066, 10.0433, 11.0189, 10.1826, 9.2923, 10.0563, 12.105, 9.6337, 8.4759,
      8.0602, 9.5565, 8.5005, 13.7613, 7.6429, 7.8368, 9.3882, 11.3, 9.4638, 8.0842, 8.3862, 9.2984,
      11.9467, 8.044, 9.8173, 8.7739, 10.6492, 10.7943, 7.0695, 14.7737, 10.3792, 8.9813, 8.212,
      9.481, 10.0636, 11.1903, 10.0112, 10.9679, 6.7801, 8.4952, 7.9869, 10.3292, 10.916, 7.0678,
      9.6641, 11.4509, 11.8302, 7.7692, 11.1258, 10.6768, 9.1281, 13.926, 7.7626, 9.4453, 10.9096,
      10.4862, 9.6575, 12.7538, 12.8907, 11.8253, 12.0033, 9.8901, 7.6704, 14.3756, 8.085, 14.4585,
      9.7458, 10.4636, 9.6617, 11.9162, 8.9838, 13.6864, 11.0701, 10.3493, 8.8599, 10.5611, 9.9935,
      13.8, 11.8722, 6.88, 13.0582, 5.2536, 13.0817, 6.228, 10.0015, 11.6247, 9.9845, 7.8039,
      12.4665, 6.4409, 7.0796, 12.7678, 8.2701, 10.4933, 11.6197, 9.787, 10.553, 10.2413, 10.4283,
      12.3741, 11.8684, 10.647, 11.8349, 8.9165, 8.4713, 7.9966, 11.5683, 13.2495, 10.17, 6.0428,
      8.9826, 10.936, 10.594, 10.1874, 11.9776, 11.8533, 7.3184, 10.8694, 8.5207, 10.4657, 12.4878,
      13.6627, 11.4, 8.9888, 9.2975, 11.0661, 8.0241, 9.8647, 11.2099, 11.837, 9.4059, 10.7396,
      12.725, 10.6105, 6.5673, 10.4287, 10.5029, 9.1571, 10.086, 7.0474, 12.4922, 10.8431, 8.913,
      10.4712, 10.2649, 8.2726, 4.6656, 4.3051, 14.0436, 7.7616, 9.4112, 11.1431, 9.2765, 12.3834,
      8.1027, 11.1258, 5.8258, 11.4296, 11.3754, 10.7339, 10.6024, 10.5366, 11.7282, 11.9249,
      8.1112, 12.115, 8.1049, 10.3292, 9.4946, 10.9611, 9.3361, 10.8098, 9.0423, 8.0825, 12.1356,
      11.1451, 11.0279, 11.913, 7.8805, 11.8289, 7.8869, 10.7615, 9.6424, 10.5437, 11.3948, 10.0427,
      8.1588, 11.8594, 12.3543, 11.3703, 12.0734, 6.4738, 10.1442, 9.7718, 6.0916, 10.2175, 10.0066,
      6.9872, 8.3201, 10.1702, 11.2037, 11.4151, 7.7892, 7.8461, 8.989, 9.9002, 8.8499, 9.6161,
      11.4195, 11.3689, 10.2762, 7.7175, 9.018, 11.1276, 11.7404, 12.1245, 7.8777, 9.0714, 7.5799,
      4.1171, 7.816, 6.4581, 12.7876, 10.9484, 8.7174, 10.135, 10.8313, 13.5033, 11.5569, 13.056,
      10.9772, 12.6123, 12.8955, 11.8724, 10.0751, 12.2012, 9.2251, 12.8689, 9.4651, 8.6523,
      13.7829, 9.1922, 10.3407, 7.8872, 8.6152, 9.3359, 8.0369, 12.4563, 8.5661, 7.5033, 12.2442,
      11.4303, 5.3638, 8.8769, 12.0061, 8.4787, 9.4595, 9.5366, 5.5011, 8.2425, 11.5571, 12.9196,
      9.872, 9.8142, 11.1397, 10.3682, 11.0547, 8.2881, 10.084, 11.0489, 11.2325, 6.9251, 11.6826,
      10.2717, 10.3522, 6.5008, 10.1192, 6.8795, 4.9937, 10.2331, 10.0362, 10.1621, 10.4016,
      10.0519, 12.2553, 11.679, 13.3142, 15.1202, 11.6187, 11.6777, 13.8806, 8.3391, 9.4367,
      10.6003, 6.976, 12.0227, 13.2488, 7.5713, 8.4592, 11.8871, 12.7861, 6.7606, 11.152, 9.6456,
      6.3534, 9.1949, 8.8962, 10.2401, 10.0978, 9.4697, 9.7486, 9.7004, 11.0385, 11.9417, 11.9293,
      8.2231, 8.4189, 8.6602, 12.8457, 10.9569, 8.4662, 7.6842, 7.9858, 10.0568, 7.7916, 9.9841,
      12.6949, 9.4868, 11.7088, 6.9564, 10.7119, 10.582, 8.1532, 12.7574, 9.9861, 8.6218, 9.4118,
      11.9044, 7.2523, 10.2972, 8.0762, 10.453, 8.9416, 9.8521, 11.5204, 10.0841, 11.1031, 11.3974,
      10.8137, 10.4521, 10.0849, 11.2749, 12.4089, 13.6834, 13.5205, 8.0139, 10.5875, 10.9784,
      12.4314, 12.1272, 7.1363, 10.5512, 6.5787, 9.0507, 8.1459, 8.7753, 13.1631, 8.9137, 8.9989,
      10.2452, 12.1414, 6.5945, 13.2498, 8.4697, 8.0091, 10.2526, 11.3426, 15.4106, 11.7895, 8.8071,
      9.5802, 8.0759, 11.3013, 11.645, 9.3197, 12.252, 6.6071, 9.026, 8.1328, 8.8008, 6.7067,
      11.8895, 8.0706, 9.7113, 12.3439, 13.1949, 12.3408, 5.5085, 9.3672, 9.2716, 8.6045, 8.4027,
      8.8664, 11.1501, 9.0481, 7.2779, 6.8117, 10.262, 6.5238, 11.38, 8.9827, 8.9651, 10.4379,
      9.2585, 11.4033, 7.4075, 6.3455, 13.9222, 10.328, 4.8145, 13.3955, 7.1528, 14.1126, 13.6366,
      11.7618, 10.0034, 8.2476, 11.9147, 9.1978, 12.1822, 9.4403, 6.8366, 8.5934, 10.1266, 9.0165,
      10.2865, 8.1505, 13.2521, 8.9561, 11.0577, 6.6502, 11.6802, 13.1252, 11.2304, 9.5314, 8.1584,
      11.2438, 11.1922, 7.4097, 10.062, 11.1198, 8.464, 11.2515, 9.489, 12.9505, 7.4792, 11.0841,
      10.2712, 6.2634, 8.1625, 8.3114, 11.9009, 9.3096, 10.0127, 10.3277, 15.212,
    ],
    jack: [
      9.887, 10.9782, 9.9126, 9.214, 9.596, 9.3811, 9.819, 9.2705, 9.5456, 10.9641, 10.1247,
      10.1723,
    ],
    theta: 10.2,
    z0: 0.0551738021383168,
    a: -0.03726276014207554,
    lo: 0.023013629194247886,
    hi: 0.9731695807675655,
  },
  bootMean: { x: [412, 398, 455, 430, 377, 441, 420, 465, 389, 402], ci: [402.4, 436.4] },
  bootMeanPct: { ci: [402.0, 436.1] },
  adjust: {
    p: [0.01, 0.04, 0.03, 0.005, 0.2, 0.8, 0.04],
    holm: [0.06, 0.16, 0.15, 0.035, 0.4, 0.8, 0.16],
    bh: [
      0.035, 0.055999999999999994, 0.055999999999999994, 0.035, 0.23333333333333336, 0.8,
      0.055999999999999994,
    ],
  },
  tbl_t1: {
    table: [
      [12, 5],
      [7, 15],
    ],
    chi2: 5.769596115958342,
    chi2P: 0.016305781584650157,
    yates: 4.322120391218687,
    yatesP: 0.03762001663484004,
    fisherP: 0.024841720377823295,
    minExp: 8.282051282051283,
    OR: 5.142857142857143,
    orCI: [1.2990586510365651, 20.36011197087379],
  },
  tbl_t2: {
    table: [
      [3, 9],
      [10, 2],
    ],
    chi2: 8.223776223776223,
    chi2P: 0.0041345076695887845,
    yates: 6.041958041958042,
    yatesP: 0.013969781921213495,
    fisherP: 0.012278137799742322,
    minExp: 5.5,
    OR: 0.06666666666666667,
    orCI: [0.008994918576948622, 0.4941061340826666],
  },
  tbl_t3: {
    table: [
      [8, 0],
      [3, 6],
    ],
    chi2: 8.242424242424242,
    chi2P: 0.004092243914197099,
    yates: 5.581702441077441,
    yatesP: 0.018149071815030404,
    fisherP: 0.009049773755656108,
    minExp: 2.823529411764706,
    OR: 31.571428571428573,
    orCI: [1.3744051504969472, 725.2265474124692],
    corrected: true,
  },
  power: {
    two: 0.8014595579222544,
    paired: 0.47471559425058424,
    two_unequal: 0.3819977875386726,
    mdePaired12: 0.8886542652934863,
    mdeTwo10: 1.3249473925791608,
  },
};

const near = (got, want, tol = 1e-6, label = "") => {
  assert.ok(
    Math.abs(got - want) <= tol * Math.max(1, Math.abs(want)),
    `${label} got ${got}, want ${want} (tol ${tol})`,
  );
};
const nearAll = (got, want, tol = 1e-6, label = "") => {
  assert.equal(got.length, want.length, `${label} length`);
  want.forEach((w, i) => near(got[i], w, tol, `${label}[${i}]`));
};
const { X, Y, D } = REF.inputs;

test("Welch two-sample t: t, Welch-Satterthwaite df, p and CI match scipy", () => {
  const r = welchT(X, Y);
  near(r.t, REF.welch.t, 1e-9, "t");
  near(r.df, REF.welch.df, 1e-9, "df");
  near(r.p, REF.welch.p, 1e-9, "p");
  near(r.diff, REF.welch.diff, 1e-9, "diff");
  nearAll(r.ci, REF.welch.ci, 1e-9, "ci");
});

test("Welch and paired t refuse degenerate input instead of inventing a number", () => {
  assert.equal(welchT([1], [2, 3]).ok, false);
  assert.equal(welchT([5, 5, 5], [7, 7]).ok, false, "zero variance in both groups");
  assert.equal(welchT([], []).ok, false);
  assert.equal(pairedT([4]).ok, false, "n = 1");
  assert.equal(pairedT([3, 3, 3]).ok, false, "all differences identical");
  assert.equal(pairedT([]).ok, false);
  const oneGroupFlat = welchT([5, 5, 5], [1, 2, 3]);
  assert.equal(oneGroupFlat.ok, true, "one flat group is still testable");
});

test("paired t: t, p, df and CI match scipy", () => {
  const r = pairedT(D);
  near(r.t, REF.paired.t, 1e-9, "t");
  near(r.p, REF.paired.p, 1e-9, "p");
  assert.equal(r.df, 9);
  nearAll(r.ci, REF.paired.ci, 1e-9, "ci");
});

test("Cohen d, Hedges g and paired d_z with exact noncentral-t CIs match scipy nct root-finding", () => {
  const e = twoSampleEffect(X, Y);
  near(e.d, REF.twoEffect.d, 1e-9, "d");
  near(e.g, REF.twoEffect.g, 1e-9, "g");
  near(e.J, REF.twoEffect.J, 1e-9, "J");
  nearAll(e.ciD, REF.twoEffect.ciD, 1e-7, "ciD");
  nearAll(e.ciG, REF.twoEffect.ciG, 1e-7, "ciG");
  assert.equal(e.method, "noncentral t");
  const z = pairedEffect(D);
  near(z.dz, REF.pairedEffect.dz, 1e-9, "dz");
  near(z.gz, REF.pairedEffect.gz, 1e-9, "gz");
  nearAll(z.ciDz, REF.pairedEffect.ciDz, 1e-7, "ciDz");
  assert.equal(twoSampleEffect([2, 2], [3, 3]).ok, false, "zero pooled SD");
  assert.equal(pairedEffect([1]).ok, false);
});

test("skewness and excess kurtosis (bias-adjusted) match scipy; undefined for n < 4 or no spread", () => {
  const s = skewKurtosis([...X, ...Y]);
  near(s.skew, REF.skewkurt.skew, 1e-9);
  near(s.kurt, REF.skewkurt.kurt, 1e-9);
  assert.equal(skewKurtosis([1, 2, 3]).skew, null);
  assert.equal(skewKurtosis([4, 4, 4, 4]).kurt, null);
});

test("Shapiro-Wilk W and Royston p match scipy for n = 3, 5, 8, 10, 21, 30", () => {
  for (const [k, c] of Object.entries(REF.shapiro)) {
    const r = shapiroWilk(c.x);
    near(r.W, c.W, 1e-6, `${k} W`);
    near(r.p, c.p, 1e-5, `${k} p`); // Royston's p is itself an approximation; scipy uses the same AS R94 routine
  }
  assert.equal(shapiroWilk([1, 2]).ok, false);
  assert.equal(shapiroWilk([3, 3, 3, 3]).ok, false);
  assert.equal(shapiroWilk([]).ok, false);
});

test("Welch ANOVA and Welch pairwise (Holm) match textbook formula; Kruskal-Wallis matches scipy", () => {
  const a = welchAnova(REF.welchAnova.groups);
  near(a.F, REF.welchAnova.F, 1e-9, "F");
  near(a.df2, REF.welchAnova.df2, 1e-9, "df2");
  near(a.p, REF.welchAnova.p, 1e-9, "p");
  near(a.eta2, REF.welchAnova.eta2, 1e-9, "eta2");
  const pw = welchPairwise(REF.welchAnova.groups);
  nearAll(
    pw.map((r) => r.p),
    REF.welchPairwise.p,
    1e-9,
    "pw p",
  );
  nearAll(
    pw.map((r) => r.pAdj),
    REF.welchPairwise.holm,
    1e-9,
    "pw holm",
  );
  assert.equal(welchAnova([[1, 2, 3]]).ok, false);
  assert.equal(welchAnova([[1, 2, 3], [4]]).ok, false);
  assert.equal(
    welchAnova([
      [1, 1, 1],
      [2, 3, 4],
    ]).ok,
    false,
    "a group with no spread",
  );
  const k = kruskalWallis(REF.welchAnova.groups);
  near(k.H, REF.kruskal.H, 1e-9, "H");
  near(k.p, REF.kruskal.p, 1e-9, "p");
  near(k.epsilon2, REF.kruskal.eps2, 1e-9);
  near(k.eta2H, REF.kruskal.eta2H, 1e-9);
});

test("Kruskal-Wallis with ties (tie-corrected H) and Dunn pairwise z, p, Holm and BH", () => {
  const k = kruskalWallis(REF.kruskalTies.groups);
  near(k.H, REF.kruskalTies.H, 1e-9, "H");
  near(k.p, REF.kruskalTies.p, 1e-9, "p");
  near(k.epsilon2, REF.kruskalTies.eps2, 1e-9);
  const d = dunn(REF.kruskalTies.groups, ["A", "B", "C"]);
  nearAll(
    d.map((r) => r.z),
    REF.dunn.z,
    1e-9,
    "z",
  );
  nearAll(
    d.map((r) => r.p),
    REF.dunn.p,
    1e-9,
    "p",
  );
  nearAll(
    d.map((r) => r.pHolm),
    REF.dunn.holm,
    1e-9,
    "holm",
  );
  nearAll(
    d.map((r) => r.pBH),
    REF.dunn.bh,
    1e-9,
    "bh",
  );
  assert.equal(kruskalWallis([[1, 2]]).ok, false);
  assert.equal(
    kruskalWallis([
      [2, 2],
      [2, 2],
    ]).ok,
    false,
  );
});

test("Mann-Whitney exact (no ties): U, p, rank-biserial, Hodges-Lehmann shift and exact CI", () => {
  const r = mannWhitney(REF.mwExact.a, REF.mwExact.b);
  assert.equal(r.method, "exact");
  near(r.u1, REF.mwExact.U1, 1e-12);
  near(r.p, REF.mwExact.p, 1e-9, "p");
  near(r.rankBiserial, REF.mwExact.rb, 1e-12);
  near(r.shift, REF.mwExact.shift, 1e-9, "shift");
  nearAll(r.shiftCI, REF.mwExact.ci, 1e-9, "ci");
  near(r.confidence, REF.mwExact.conf, 1e-9, "achieved confidence");
});

test("Mann-Whitney with ties uses the tie-corrected normal approximation (scipy asymptotic, continuity on)", () => {
  const r = mannWhitney(REF.mwTies.a, REF.mwTies.b);
  assert.equal(r.ties, true);
  assert.match(r.method, /normal/);
  near(r.u1, REF.mwTies.U1, 1e-12);
  near(r.p, REF.mwTies.p, 1e-9, "p");
  near(r.rankBiserial, REF.mwTies.rb, 1e-12);
  near(r.shift, REF.mwTies.shift, 1e-12, "shift");
  const big = mannWhitney(REF.mwLarge.a, REF.mwLarge.b); // n1 + n2 = 30 <= 40 and no ties -> exact
  assert.equal(big.method, "exact");
  near(big.p, REF.mwLarge.pExact, 1e-9, "exact p, n = 14 + 16");
  assert.ok(Math.abs(big.p - REF.mwLarge.p) < 0.02, "exact and asymptotic p agree closely");
  assert.equal(mannWhitney([], [1]).ok, false);
});

test("Mann-Whitney edge cases: n = 1 per group, identical values", () => {
  const one = mannWhitney([5], [3]);
  assert.equal(one.ok, true);
  assert.equal(one.p, 1, "two-sided exact p cannot go below 1 with one pair");
  const same = mannWhitney([2, 2, 2], [2, 2]);
  assert.equal(same.ok, true);
  assert.equal(same.p, 1);
  assert.equal(same.rankBiserial, 0);
});

test("Wilcoxon signed-rank exact: W, p, rank-biserial, pseudomedian and exact CI", () => {
  const r = wilcoxonSignedRank(REF.wsrExact.d);
  assert.equal(r.method, "exact");
  near(r.wPlus, REF.wsrExact.wPlus, 1e-12);
  near(Math.min(r.wPlus, r.wMinus), REF.wsrExact.W, 1e-12);
  near(r.p, REF.wsrExact.p, 1e-12, "p");
  near(r.rankBiserial, REF.wsrExact.rb, 1e-12);
  near(r.pseudomedian, REF.wsrExact.pseudo, 1e-12);
  nearAll(r.pseudomedianCI, REF.wsrExact.ci, 1e-9, "ci");
  near(r.confidence, REF.wsrExact.conf, 1e-12);
});

test("Wilcoxon signed-rank with a zero and ties: zero dropped, tie-corrected normal p (scipy approx, continuity on)", () => {
  const r = wilcoxonSignedRank(REF.wsrTies.d);
  assert.equal(r.zeros, 1);
  assert.equal(r.n, REF.wsrTies.n);
  assert.equal(r.ties, true);
  near(r.wPlus, REF.wsrTies.wPlus, 1e-12);
  near(r.p, REF.wsrTies.p, 1e-9, "p");
  near(r.pseudomedian, REF.wsrTies.pseudo, 1e-12);
  assert.equal(wilcoxonSignedRank([0, 0, 0]).ok, false);
  assert.equal(wilcoxonSignedRank([]).ok, false);
  const one = wilcoxonSignedRank([2]);
  assert.equal(one.ok, true);
  assert.equal(one.p, 1, "n = 1: exact two-sided p is 1");
});

test("Pearson, Spearman and Kendall tau-b match scipy (Fisher-z CIs for Pearson/Spearman)", () => {
  const p = pearson(REF.pearson.x, REF.pearson.y);
  near(p.r, REF.pearson.r, 1e-12);
  near(p.p, REF.pearson.p, 1e-9);
  nearAll(p.ci, REF.pearson.ci, 1e-9, "pearson ci");
  const s = spearman(REF.pearson.x, REF.pearson.y);
  near(s.rho, REF.spearman.rho, 1e-12);
  near(s.p, REF.spearman.p, 1e-9);
  nearAll(s.ci, REF.spearman.ci, 1e-9, "spearman ci");
  const k = kendallTau(REF.pearson.x, REF.pearson.y);
  assert.equal(k.method, "exact");
  near(k.tau, REF.kendall.tau, 1e-12);
  near(k.p, REF.kendall.p, 1e-9);
  assert.ok(k.ci[0] < k.tau && k.tau < k.ci[1] + 1e-9, "bootstrap CI brackets tau");
});

test("Kendall and Spearman with ties: tau-b tie-corrected normal p matches scipy", () => {
  const k = kendallTau(REF.kendallTies.x, REF.kendallTies.y);
  assert.match(k.method, /normal/);
  near(k.tau, REF.kendallTies.tau, 1e-12);
  near(k.p, REF.kendallTies.p, 1e-9);
  const s = spearman(REF.kendallTies.x, REF.kendallTies.y);
  near(s.rho, REF.spearmanTies.rho, 1e-12);
  near(s.p, REF.spearmanTies.p, 1e-9);
});

test("correlation edge cases: n < 3, constant column, perfect correlation, NaN pairs dropped", () => {
  assert.equal(pearson([1, 2], [2, 3]).ok, false);
  assert.equal(pearson([1, 2, 3], [5, 5, 5]).ok, false);
  assert.equal(spearman([], []).ok, false);
  assert.equal(kendallTau([1, 2, 2], [4, 4, 4]).ok, false);
  const perfect = pearson([1, 2, 3, 4], [2, 4, 6, 8]);
  assert.equal(perfect.r, 1);
  assert.equal(perfect.p, 0);
  assert.equal(pearson([1, 2, 3, NaN, 5], [2, 1, 4, 9, 5]).n, 4);
});

test("simple OLS: coefficients, SEs, p, CIs, R2, leverage, studentised residuals, Cook, mean CI and prediction interval", () => {
  const f = simpleOLS(REF.pearson.x, REF.pearson.y);
  const o = REF.ols;
  near(f.slope.est, o.slope, 1e-9);
  near(f.slope.se, o.seSlope, 1e-9);
  near(f.slope.p, o.pSlope, 1e-9);
  near(f.intercept.est, o.intercept, 1e-9);
  near(f.intercept.se, o.seInt, 1e-9);
  nearAll(f.slope.ci, o.slopeCI, 1e-9, "slope ci");
  nearAll(f.intercept.ci, o.intCI, 1e-9, "intercept ci");
  near(f.r2, o.r2, 1e-9);
  near(f.adjR2, o.adjR2, 1e-9);
  near(f.sigma, o.sigma, 1e-9);
  nearAll(f.leverage, o.leverage, 1e-9, "leverage");
  nearAll(f.studentized, o.stud, 1e-9, "studentised");
  nearAll(f.cook, o.cook, 1e-9, "cook");
  const at = f.at(400);
  near(at.fit, o.at400.fit, 1e-9);
  nearAll(at.mean, o.at400.mean, 1e-9, "mean CI");
  nearAll(at.prediction, o.at400.pred, 1e-9, "prediction interval");
  assert.ok(
    at.prediction[1] - at.prediction[0] > at.mean[1] - at.mean[0],
    "prediction interval is wider",
  );
  assert.equal(f.shapiro.ok, true);
});

test("OLS refuses n < 3 and a constant predictor; perfect fit has zero-residual SEs without NaN p", () => {
  assert.equal(simpleOLS([1, 2], [1, 2]).ok, false);
  assert.equal(simpleOLS([3, 3, 3], [1, 2, 3]).ok, false);
  const perfect = simpleOLS([1, 2, 3, 4], [3, 5, 7, 9]);
  assert.equal(perfect.ok, true);
  near(perfect.slope.est, 2, 1e-12);
  assert.equal(perfect.slope.p, 0);
});

test("Holm and Benjamini-Hochberg adjusted p-values match reference (ties, NaN passthrough, monotone)", () => {
  nearAll(holm(REF.adjust.p), REF.adjust.holm, 1e-12, "holm");
  nearAll(benjaminiHochberg(REF.adjust.p), REF.adjust.bh, 1e-12, "bh");
  const withNaN = holm([0.01, NaN, 0.04]);
  assert.ok(Number.isNaN(withNaN[1]));
  near(withNaN[0], 0.02, 1e-12);
  assert.deepEqual(holm([]), []);
  assert.deepEqual(benjaminiHochberg([0.5]), [0.5]);
  for (const adj of [holm(REF.adjust.p), benjaminiHochberg(REF.adjust.p)])
    adj.forEach((v, i) => assert.ok(v >= REF.adjust.p[i] - 1e-15 && v <= 1));
});

test("2x2 tables: chi-square (with/without Yates), Fisher exact, odds ratio and Woolf CI match scipy", () => {
  for (const key of ["tbl_t1", "tbl_t2", "tbl_t3"]) {
    const t = REF[key];
    const r = twoByTwo(t.table);
    near(r.chi2, t.chi2, 1e-9, `${key} chi2`);
    near(r.chi2P, t.chi2P, 1e-9, `${key} chi2 p`);
    near(r.chi2Yates, t.yates, 1e-9, `${key} yates`);
    near(r.chi2YatesP, t.yatesP, 1e-9, `${key} yates p`);
    near(r.fisherP, t.fisherP, 1e-9, `${key} fisher`);
    near(r.minExpected, t.minExp, 1e-9, `${key} minExp`);
    near(r.oddsRatio, t.OR, 1e-9, `${key} OR`);
    nearAll(r.orCI, t.orCI, 1e-7, `${key} OR CI`);
    assert.equal(r.orCorrected, Boolean(t.corrected));
  }
  assert.equal(
    twoByTwo([
      [0, 0],
      [3, 4],
    ]).ok,
    false,
    "an empty row",
  );
  assert.equal(
    twoByTwo([
      [1.5, 2],
      [3, 4],
    ]).ok,
    false,
    "non-integer counts",
  );
});

test("power and minimum detectable effect match scipy noncentral t", () => {
  near(tPower(0.5, { design: "two", n1: 64, n2: 64 }), REF.power.two, 1e-8, "two-sample");
  near(tPower(0.6, { design: "paired", n: 12 }), REF.power.paired, 1e-8, "paired");
  near(tPower(0.8, { design: "two", n1: 8, n2: 12 }), REF.power.two_unequal, 1e-8, "unequal");
  near(
    minDetectableEffect({ design: "paired", n: 12 }).d,
    REF.power.mdePaired12,
    1e-6,
    "MDE paired n=12",
  );
  near(
    minDetectableEffect({ design: "two", n1: 10, n2: 10 }).d,
    REF.power.mdeTwo10,
    1e-6,
    "MDE two n=10",
  );
  assert.equal(minDetectableEffect({ design: "paired", n: 1 }).ok, false);
  assert.ok(Number.isNaN(tPower(0.5, { design: "paired", n: 1 })));
});

test("permutation test: exact enumeration matches scipy.permutation_test (paired sign-flip and two-sample)", () => {
  const p = permutationTest({ a: REF.permPaired.d, paired: true });
  assert.equal(p.exact, true);
  near(p.observed, REF.permPaired.obs, 1e-12);
  near(p.p, REF.permPaired.p, 1e-12, "paired p");
  const t = permutationTest({ a: REF.permTwo.a, b: REF.permTwo.b });
  assert.equal(t.exact, true);
  near(t.p, REF.permTwo.p, 1e-12, "two-sample p");
  assert.equal(permutationTest({ a: [1], paired: true }).ok, false);
});

test("permutation Monte Carlo is seeded: same seed reproduces, different seed differs, p never 0", () => {
  const a = Array.from({ length: 30 }, (_, i) => 100 + (i % 7) * 3 + i * 0.1);
  const b = Array.from({ length: 30 }, (_, i) => 110 + (i % 5) * 4 + i * 0.1);
  const r1 = permutationTest({ a, b, B: 2000, seed: 3 });
  const r2 = permutationTest({ a, b, B: 2000, seed: 3 });
  const r3 = permutationTest({ a, b, B: 2000, seed: 4 });
  assert.equal(r1.exact, false);
  assert.equal(r1.p, r2.p);
  assert.ok(r1.p > 0);
  assert.ok(r3.p > 0 && r3.p <= 1);
  assert.equal(r1.permutations, 2000);
});

test("BCa levels equal the scipy formula on fixed bootstrap and jackknife statistics", () => {
  const lv = bcaLevels(REF.bca.theta, REF.bca.boots, REF.bca.jack);
  near(lv.z0, REF.bca.z0, 1e-9, "z0");
  near(lv.a, REF.bca.a, 1e-9, "acceleration");
  near(lv.lo, REF.bca.lo, 1e-9, "lo level");
  near(lv.hi, REF.bca.hi, 1e-9, "hi level");
  assert.equal(
    bcaLevels(10, [11, 12, 13], [1, 2, 3]),
    null,
    "all resamples above theta: bias undefined",
  );
});

test("bootstrap CI is seeded and agrees with scipy bootstrap within Monte Carlo error (different RNG streams)", () => {
  const mean = (rows) => rows.reduce((s, v) => s + v, 0) / rows.length;
  const a = bootstrapCI(X, mean, { B: 8000, seed: 21, method: "bca" });
  const b = bootstrapCI(X, mean, { B: 8000, seed: 21, method: "bca" });
  assert.deepEqual(a.ci, b.ci, "same seed, same interval");
  assert.notDeepEqual(a.ci, bootstrapCI(X, mean, { B: 8000, seed: 22, method: "bca" }).ci);
  nearAll(a.ci, REF.bootMean.ci, 0.004, "BCa vs scipy (MC tolerance 0.4%)");
  const pct = bootstrapCI(X, mean, { B: 8000, seed: 21, method: "percentile" });
  nearAll(pct.ci, REF.bootMeanPct.ci, 0.004, "percentile vs scipy (MC tolerance 0.4%)");
  assert.ok(a.ci[0] < 415.7 && a.ci[1] > 415.7, "brackets the sample mean");
  assert.equal(bootstrapCI([5], mean).ok, false);
  assert.equal(bootstrapCI([], mean).ok, false);
  const flat = bootstrapCI([4, 4, 4, 4], mean);
  assert.equal(flat.ok, true, "zero variance still returns a degenerate interval");
  assert.deepEqual(flat.ci, [4, 4]);
  const stratified = bootstrapCI(
    [1, 2, 3, 10, 11, 12],
    (rows) => rows.filter((v) => v > 5).length,
    { strata: [0, 0, 0, 1, 1, 1], B: 200, seed: 1 },
  );
  assert.deepEqual(stratified.ci, [3, 3], "stratified resampling keeps group sizes fixed");
});

test("Friedman (same students, k conditions, with ties) matches scipy; Kendall W; refuses k < 3", () => {
  const rows = [
    [3, 5, 4, 6],
    [2, 2, 5, 4],
    [1, 3, 3, 8],
    [4, 4, 4, 4.5],
    [2, 6, 5, 5],
    [7, 1, 2, 3],
  ];
  const f = friedman(rows);
  near(f.Q, 5.83018867924529, 1e-9, "Q");
  near(f.p, 0.12017061872697983, 1e-9, "p");
  near(f.kendallW, 0.32389937106918276, 1e-9, "W");
  assert.equal(
    friedman([
      [1, 2],
      [2, 1],
    ]).ok,
    false,
  );
  assert.equal(
    friedman([
      [1, 1, 1],
      [2, 2, 2],
    ]).ok,
    false,
  );
});

const SKILLS = ["Listening", "Speaking", "Reading", "Writing"];
const demoPair = (students) => pairChoices(students, "scale")[0].key;

test("question runner on the demo class: effect first, assumptions, small-n handling, Holm/BH family, reproducible", () => {
  const students = demoClass();
  const params = { pairKey: demoPair(students), domain: "Reading", measure: "scale" };
  const a = runQuestion("grew", students, params, SKILLS);
  const b = runQuestion("grew", students, params, SKILLS);
  assert.equal(a.ok, true);
  assert.equal(a.n, 12);
  assert.match(a.effect.name, /d_z|rank-biserial/);
  assert.ok(a.assumptions.some((x) => /Bell-shaped/.test(x.name)));
  assert.ok(a.notMean.includes("does not show why"));
  assert.ok(a.power.d > 0);
  assert.equal(a.family.length, 4);
  a.family.forEach((r) => assert.ok(r.pHolm >= r.p && r.pBH <= r.pHolm + 1e-12));
  assert.deepEqual(
    a.also.map((x) => x.p),
    b.also.map((x) => x.p),
    "seeded: identical on rerun",
  );
  assert.ok(!JSON.stringify(a).match(/MSTAR (probability|prediction)/i));
});

test("levels get rank methods only: grew-by-level refuses across grades; related-by-level never runs Pearson or OLS", () => {
  const students = demoClass();
  const g = runQuestion(
    "grew",
    students,
    { pairKey: "x", domain: "Reading", measure: "level" },
    SKILLS,
  );
  assert.equal(g.ok, false);
  assert.match(g.reason, /same tested grade/);
  const r = runQuestion(
    "related",
    students,
    { year: "2023-24", domain: "Reading", domainB: "Writing", measure: "level" },
    SKILLS,
  );
  assert.equal(r.ok, true);
  assert.match(r.primary.name, /Spearman/);
  assert.ok(!r.also.some((x) => /Pearson/.test(x.name)));
  assert.equal(r.fit, undefined);
  assert.match(r.assumptions.map((x) => x.text).join(" "), /ordered bands/);
});

test("question runner degrades gracefully: n = 2 pairs, one-group split, everyone above the cut", () => {
  const students = demoClass().slice(0, 2);
  const g = runQuestion(
    "grew",
    students,
    { pairKey: demoPair(students), domain: "Reading", measure: "scale" },
    SKILLS,
  );
  assert.equal(g.ok, false);
  assert.match(g.reason, /at least 3/);
  assert.ok(g.chart.points.length === 2, "the two changes are still plotted");
  const all = demoClass();
  const d = runQuestion(
    "differ",
    all,
    { year: "2023-24", domain: "Reading", splitMode: "custom", chosen: [] },
    SKILLS,
  );
  assert.equal(d.ok, false);
  const s = runQuestion(
    "share",
    all,
    {
      year: "2023-24",
      domain: "Reading",
      splitMode: "custom",
      chosen: all.slice(0, 6).map((x) => x.id),
      threshold: 2,
    },
    [...SKILLS, "Overall"],
  );
  assert.equal(s.ok, false);
  assert.match(s.reason, /nothing to compare/);
});

test("grades question: repeated-measures Friedman on the demo class; independent Welch/Kruskal path when grades differ", () => {
  const students = demoClass();
  const rep = runQuestion("grades", students, { domain: "Reading" }, SKILLS);
  assert.equal(rep.ok, true);
  assert.equal(rep.mode, "repeated");
  assert.equal(rep.primary.name, "Friedman test");
  assert.ok(rep.post.length === 3 && rep.post.every((x) => x.pHolm >= x.p - 1e-12));
  const split = demoClass();
  split.forEach((st, i) =>
    (st.official || [])
      .filter((r) => r.year === "2023-24")
      .forEach((r) => {
        r.grade = i % 2 ? 6 : 7;
      }),
  );
  const ind = runQuestion("grades", split, { domain: "Reading" }, SKILLS);
  assert.equal(ind.ok, true);
  assert.equal(ind.mode, "independent");
  assert.match(ind.primary.name, /Welch ANOVA|Kruskal-Wallis/);
  assert.ok(ind.post.length === 1);
});

test("two-group and share questions: custom split gives exact tests; chosen groups are labelled and independent", () => {
  const students = demoClass();
  const ids = students.slice(0, 6).map((x) => x.id);
  const d = runQuestion(
    "differ",
    students,
    { year: "2023-24", domain: "Reading", splitMode: "custom", chosen: ids, measure: "scale" },
    SKILLS,
  );
  assert.equal(d.ok, true);
  assert.equal(d.n, 12);
  assert.ok(d.also.some((x) => /Permutation test \(exact\)/.test(x.name)));
  assert.ok(d.assumptions.some((x) => /Independent groups/.test(x.name)));
  const s = runQuestion(
    "share",
    students,
    { year: "2023-24", domain: "Overall", splitMode: "custom", chosen: ids, threshold: 4 },
    [...SKILLS, "Overall"],
  );
  assert.equal(s.ok, true);
  assert.equal(s.primary.name, "Fisher exact test");
  assert.equal(s.family.length, 5);
});
