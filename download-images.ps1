# Downloads all presentation photos from Wikimedia Commons into assets\img so the deck works offline.
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
Set-Location -Path $PSScriptRoot
New-Item -ItemType Directory -Force -Path 'assets\img' | Out-Null
$list = @(
  @('citadel2022', 'https://commons.wikimedia.org/wiki/Special:FilePath/The_Citadel_of_Erbil%2C_Hawler%2C_Erbil_Governorate%2C_Iraq.jpg?width=1920'),
  @('citadelWLM', 'https://commons.wikimedia.org/wiki/Special:FilePath/Erbil_Citadel%2C_Erbil%2C_Kurdistan_Region_of_Iraq.jpg?width=1920'),
  @('citadelMachko', 'https://commons.wikimedia.org/wiki/Special:FilePath/Erbil_Citadel_and_Machko_tea_house.jpg?width=1920'),
  @('citadelPano', 'https://commons.wikimedia.org/wiki/Special:FilePath/Panorama_view_of_the_Erbil_Citadel%2C_Erbil_Governorate%2C_Iraqi_Kurdistan.jpg?width=1920'),
  @('citadelInside', 'https://commons.wikimedia.org/wiki/Special:FilePath/1._Interior_of_Erbil_Citadel%2C_Hawler%2C_Erbil_Governorate%2C_Iraq.jpg?width=1280'),
  @('citadelWall', 'https://commons.wikimedia.org/wiki/Special:FilePath/1._Part_of_the_wall_of_Erbil_Citadel%2C_Hawler%2C_Erbil_Governorate%2C_Iraq.jpg?width=1920'),
  @('citadelMosque', 'https://commons.wikimedia.org/wiki/Special:FilePath/143._Grand_Mosque._Interior_of_Erbil_Citadel%2C_Hawler%2C_Erbil_Governorate%2C_Iraq.jpg?width=1280'),
  @('textileHouse', 'https://commons.wikimedia.org/wiki/Special:FilePath/A_traditional_Kurdish_house_interior%2C_Kurdish_Textile_and_Cultural_Museum%2C_Citadel_of_Erbil.jpg?width=1280'),
  @('textileCost', 'https://commons.wikimedia.org/wiki/Special:FilePath/Kurdish_Costumes_on_Display_-_Kurdish_Textile_Museum_-_Erbil_-_Iraq.jpg?width=1280'),
  @('skylineNight', 'https://commons.wikimedia.org/wiki/Special:FilePath/Erbil_skyline_at_night-2025.png?width=1920'),
  @('skylineCit', 'https://commons.wikimedia.org/wiki/Special:FilePath/View_of_Erbil_skyline_from_the_Citadel_in_the_Kurdistan_Region_of_Iraq_03.jpg?width=1920'),
  @('aerialCentral', 'https://commons.wikimedia.org/wiki/Special:FilePath/Aerial_view_of_central_Erbil%2C_Kurdistan.jpg?width=1280'),
  @('minaret', 'https://commons.wikimedia.org/wiki/Special:FilePath/Mudhafaria_Minaret%2C_Arbil.jpg?width=1280'),
  @('minaretEve', 'https://commons.wikimedia.org/wiki/Special:FilePath/Mudhafaria_Minaret_(evening).jpg?width=1920'),
  @('bazaarCovered', 'https://commons.wikimedia.org/wiki/Special:FilePath/View_of_the_covered_bazar_(bazari_qaysari)_in_Erbil%2C_the_Kurdistan_Region_DSF1597.jpg?width=1280'),
  @('bazaarQaisari', 'https://commons.wikimedia.org/wiki/Special:FilePath/Erbil_Qaisari_Bazaar.jpg?width=1280'),
  @('sharPark', 'https://commons.wikimedia.org/wiki/Special:FilePath/Shar_Park_and_adjacent_bazaar_at_the_heart_of_Hawler%2C_Erbil%2C_Iraq._They_lie_before_Erbil_Citadel%27s_southern_aspect.jpg?width=1280'),
  @('jalil', 'https://commons.wikimedia.org/wiki/Special:FilePath/Jalil_Khayat_Mosque_in_Erbil_03.jpg?width=1920'),
  @('jalilV', 'https://commons.wikimedia.org/wiki/Special:FilePath/Jalil_Khayat_Mosque_in_Erbil_01.jpg?width=1280'),
  @('samiPark', 'https://commons.wikimedia.org/wiki/Special:FilePath/Parki_Sami_Abdulrahman_in_Erbil%2C_capital_of_the_Kurdistan_Region_of_Iraq.jpg?width=1920'),
  @('samiLake', 'https://commons.wikimedia.org/wiki/Special:FilePath/Lake_of_Sami_Abdulrahman_Park.jpg?width=1280'),
  @('airport', 'https://commons.wikimedia.org/wiki/Special:FilePath/Erbil_International_Airport.JPG?width=1280'),
  @('ishtarSeal', 'https://commons.wikimedia.org/wiki/Special:FilePath/Ishtar_of_Arbela_Neo-Assyrian_cylinder_seal.png?width=1280'),
  @('alexander', 'https://commons.wikimedia.org/wiki/Special:FilePath/Alexandermosaic.jpg?width=1920'),
  @('kurdMan', 'https://commons.wikimedia.org/wiki/Special:FilePath/A_Kurdish_man_wearing_traditional_Kurdish_clothes_at_the_Citadel_in_Erbil%2C_the_capital_of_the_Kurdistan_Region_DSF6550.jpg?width=1920')
)
$n = 0
foreach ($i in $list) {
  $n++
  $out = Join-Path 'assets\img' ($i[0] + '.jpg')
  Write-Host ('[' + $n + '/' + $list.Count + '] ' + $i[0])
  try { Invoke-WebRequest -Uri $i[1] -OutFile $out -UserAgent 'ErbilStudentPresentation/1.0' -UseBasicParsing } catch { Write-Host '   failed - will load online instead' }
  Start-Sleep -Milliseconds 400
}
Write-Host 'Done. You can now open index.html offline.'
Read-Host 'Press Enter to close'
