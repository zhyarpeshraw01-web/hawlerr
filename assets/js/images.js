/* Image registry — all photos are from Wikimedia Commons (free licences).
   Each image is first looked for in assets/img/<key>.jpg (run the download script for offline use),
   otherwise it is loaded live from Wikimedia Commons. */
window.IMAGES = {
  citadel2022:   ["The Citadel of Erbil, Hawler, Erbil Governorate, Iraq.jpg", "Osama Shukir Muhammed Amin", 1920],
  citadelWLM:    ["Erbil Citadel, Erbil, Kurdistan Region of Iraq.jpg", "Wiki Loves Monuments 2014 – Wikimedia Commons", 1920],
  citadelMachko: ["Erbil Citadel and Machko tea house.jpg", "Rawen pasha", 1920],
  citadelPano:   ["Panorama view of the Erbil Citadel, Erbil Governorate, Iraqi Kurdistan.jpg", "Osama Shukir Muhammed Amin", 1920],
  citadelInside: ["1. Interior of Erbil Citadel, Hawler, Erbil Governorate, Iraq.jpg", "Wikimedia Commons", 1280],
  citadelWall:   ["1. Part of the wall of Erbil Citadel, Hawler, Erbil Governorate, Iraq.jpg", "Wikimedia Commons", 1920],
  citadelMosque: ["143. Grand Mosque. Interior of Erbil Citadel, Hawler, Erbil Governorate, Iraq.jpg", "Wikimedia Commons", 1280],
  textileHouse:  ["A traditional Kurdish house interior, Kurdish Textile and Cultural Museum, Citadel of Erbil.jpg", "Osama Shukir Muhammed Amin", 1280],
  textileCost:   ["Kurdish Costumes on Display - Kurdish Textile Museum - Erbil - Iraq.jpg", "Adam Jones, Ph.D.", 1280],
  skylineNight:  ["Erbil skyline at night-2025.png", "Dee Billz", 1920],
  skylineCit:    ["View of Erbil skyline from the Citadel in the Kurdistan Region of Iraq 03.jpg", "Levi Clancy", 1920],
  aerialCentral: ["Aerial view of central Erbil, Kurdistan.jpg", "Lamacchiacosta", 1280],
  minaret:       ["Mudhafaria Minaret, Arbil.jpg", "Vladimir Lysenko", 1280],
  minaretEve:    ["Mudhafaria Minaret (evening).jpg", "Wikimedia Commons", 1920],
  bazaarCovered: ["View of the covered bazar (bazari qaysari) in Erbil, the Kurdistan Region DSF1597.jpg", "Levi Meir Clancy", 1280],
  bazaarQaisari: ["Erbil Qaisari Bazaar.jpg", "Wikimedia Commons", 1280],
  sharPark:      ["Shar Park and adjacent bazaar at the heart of Hawler, Erbil, Iraq. They lie before Erbil Citadel's southern aspect.jpg", "Osama Shukir Muhammed Amin", 1280],
  jalil:         ["Jalil Khayat Mosque in Erbil 03.jpg", "Wikimedia Commons", 1920],
  jalilV:        ["Jalil Khayat Mosque in Erbil 01.jpg", "Wikimedia Commons", 1280],
  samiPark:      ["Parki Sami Abdulrahman in Erbil, capital of the Kurdistan Region of Iraq.jpg", "Levi Clancy", 1920],
  samiLake:      ["Lake of Sami Abdulrahman Park.jpg", "Sarchia Khursheed", 1280],
  airport:       ["Erbil International Airport.JPG", "Jeffrey Beall", 1280],
  ishtarSeal:    ["Ishtar of Arbela Neo-Assyrian cylinder seal.png", "Wikimedia Commons", 1280],
  alexander:     ["Alexandermosaic.jpg", "Magrippa (photo) – Naples National Archaeological Museum", 1920],
  kurdMan:       ["A Kurdish man wearing traditional Kurdish clothes at the Citadel in Erbil, the capital of the Kurdistan Region DSF6550.jpg", "Levi Meir Clancy", 1920],
};
window.commonsURL = function (file, w) {
  return "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(file.replace(/ /g, "_")) + (w ? "?width=" + w : "");
};
window.commonsPage = function (file) {
  return "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(file.replace(/ /g, "_"));
};
