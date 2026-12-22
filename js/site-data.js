// Everything measured about the house and yard. Units are feet.
// Origin: the house-side corner of the patio nearest the block wall.
// x runs along the back of the house (+x = downhill / tree side, -x = block wall side).
// z runs out from the house into the yard. y is up; 0 = patio level.
//
// Sources: "owner" = given by the owner. "video" = measured from a camera
// reconstruction of the walkthrough video, scaled to the patio. "sat" = traced from
// satellite view, scaled to the patio. "eye" = estimated from photos. "photo" = worked out
// from the angles in photos taken after the yard was graded; good to roughly 5 to 10 ft.
window.SITE = {
  lat: 38.4,
  azX: 145.8,                                        // compass bearing of +x (sat)
  patio: { x: 36, z: 30 },                           // owner
  // Existing 12 x 20 hardtop gazebo: bolted down in the middle of the patio (owner).
  // fromEdge = patio yard edge to roof edge; 9 is dead centre. Photos suggest it may sit nearer
  // the yard edge (about 1.5), so confirm with a tape measure.
  gazebo: { x: 18, w: 20, d: 12, fromEdge: 9, eave: 7.3, mid: 9.4, top: 10.4 },
  house: { x0: 1.5, x1: 35.7, z1: 0, z0: -45, eave: 18.6, ridge: 25 }, // video; depth sat; ridge eye
  annex: { x0: -17, x1: 1.5, z0: -40, z1: -13, high: 13, low: 9 },     // video; depth sat; heights eye
  windows: [                                         // back wall: x0, x1, y0, y1 (video)
    [3, 11, 3.6, 7.1], [3.5, 11, 13, 17.4], [31, 34.6, 4.4, 7.1]],
  slider: [17.6, 25, 0.2, 7.1],                      // video
  // A satellite measurement from the patio corner agrees with the wall face to about 2 ft.
  wall: { face: -47, t: 3, z0: -73, z1: 79, h: 5.1 },// face and height video; ends sat
  hill: { toe: -52, crest: -77, h0: 5.5, h1: 18.5 }, // video
  // Black metal fence around the graded yard (photo). The last two points, joining it to
  // the end of the block wall, are assumed: no photo shows that stretch.
  fence: [[35.7,-16],[54,-16],[54,8],[41,30],[10,84],[-15,105],[-46,105],[-46,79]],
  // Planned shed: its back corner, 3 ft inside the fence where that nears the block wall (owner: far back corner)
  shed: { x: -43, z: 102 },
  gate: [[-46.9,-37],[-9,-37]],
  // Stock-tank planters along the fence beside the house (photo): x, z, length, turn in degrees
  planters: [[51,-5,8,90],[51,5,8,90]],
  // Edge of the level ground. Downhill side is about 3 ft outside the fence (photo), the rest
  // is from satellite view. The bank falls away outside this line.
  clearing: [[57,-18],[57,9],[44,32],[13,86],[-13,108.5],[-46,109],[-50,129],[-84,129],[-100,122],[-92,98],[-79,74],[-79,40],[-84,23],[-92,2],[-86,-40],
    [-70,-74],[-52,-76],[-24,-84],[21,-86],[60,-74],[60,-45]],
  // Street side of the house, worked out from three photos matched together and scaled so the
  // garage doors are 7 ft tall (photo). Widths are then drawn about 9% narrower than the photos
  // suggest so that they fit the house width measured from the back. A tape measure of the front
  // should replace all of this. z = depth of each wall; the siding wing is at house.z0.
  front: { z: -39, overhang: 1,
    wing: { x0: 25.3, x1: 35.7, z: -45, eaves: [24.1, 37.7], eave: 18.7, peak: 22.1, windows: [[27.9, 33.2, 2, 7.6], [28, 33.2, 13.1, 17.95]] },
    bay: { x0: 4.35, x1: 17.95, z: -40.4, y0: 9.5, eaves: [3.5, 18.8], eave: 18.9, peak: 22.7, windows: [[8.65, 13.8, 13, 17.9], [15.3, 17.1, 15.1, 17.9], [5.25, 7.1, 15.1, 17.9]] },
    garage: { x0: 3.75, x1: 18.35, h: 7 }, single: { x0: -7.05, x1: .05, h: 7, z: -37.3, wall: -9 },
    // The single garage looks about 10.5 ft wide from the street but 18.5 ft from the back yard.
    // Where it changes width cannot be seen, so this depth is assumed.
    annexStep: -27,
    door: { x0: 21.1, x1: 24.9, h: 7.6 }, porch: { x: 20.35, z: -42.9, w: 2.4, h: 4.9, x0: 19, high: 12, low: 9.7 },
    sideWindows: [[-18.9, -16.2, 7.8, 13.7], [-12.8, -10.7, 15.4, 17.4], [-26.4, -23.6, 16.6, 17.7], [-24.8, -23.4, 5, 7], [-5, -2, 14.9, 17.5], [-5, -2, 4.2, 7]], // z0, z1, y0, y1
    // Flower bed edge and plants, from one night photo; good to a few feet
    curb: [[22.3,-45.6],[20.2,-48.5],[19.4,-52],[21,-56.5],[22.4,-60.4],[24.9,-62.8],[28.8,-64.3],[33.2,-65.2],[37.7,-65.7],[44,-66.5]],
    bed: [[43,-60],[39,-52],[36.5,-45.1],[25,-45.1]],
    plants: [['tall',32.1,-49.4],['tall',26.6,-49.3],['pink',33.3,-53.4],['pink',31.8,-56.2],['pink',26,-54.5],['pink',34.8,-59.1],['low',37.9,-61.2],['low',34.5,-62.6],['low',29,-62.3],['low',37.2,-55.9],['low',28.1,-58.5]],
    // Driveway: only the part beside the garages and bed shows in photos; the rest is assumed
    drive: [[62,-69],[64,-83],[20,-87],[-14,-82],[-24,-68],[-24,-42],[-9.5,-37.2],[1.5,-37.2],[1.5,-38.9],[19,-38.9],[19,-45.2]],
    open: [[-52,-70],[-52,-100],[70,-100],[72,-60],[40,-45]] }, // kept free of drawn trees so the front can be seen
  // Where the level pad ends on the downhill side (photo)
  edge: [[57,-18],[57,9],[44,32],[13,86],[-13,108.5],[-46,109]],
};
