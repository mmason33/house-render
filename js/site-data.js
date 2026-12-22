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
  house: { x0: -1.1, x1: 35.7, z1: 0, z0: -45.7, eave: 18.6, ridge: 25 }, // video; depth sat; ridge eye
  // Single garage under one sloping roof. Front and back photos agree on its width; it stops
  // 14.6 ft short of the back of the house. The same photos moved the house corner to x = -1.1.
  annex: { x0: -12.5, x1: -1.1, z0: -38, z1: -14.6, high: 13.1, low: 9.2 }, // photo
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
  gate: [[-46.9,-37],[-12.5,-37]],
  // Stock-tank planters along the fence beside the house (photo): x, z, length, turn in degrees
  planters: [[51,-5,8,90],[51,5,8,90]],
  // Edge of the level ground. Downhill side is about 3 ft outside the fence (photo), the rest
  // is from satellite view. The bank falls away outside this line.
  clearing: [[57,-18],[57,9],[44,32],[13,86],[-13,108.5],[-46,109],[-50,129],[-84,129],[-100,122],[-92,98],[-79,74],[-79,40],[-84,23],[-92,2],[-86,-40],
    [-70,-74],[-52,-76],[-24,-84],[21,-86],[60,-74],[60,-45]],
  // Street side of the house, worked out from three photos matched together, with 16 x 7 ft and
  // 7 ft tall garage doors for scale (photo). z = depth of each wall; the wing is at house.z0.
  front: { z: -39.7, overhang: 1,
    wing: { x0: 24.51, x1: 35.7, z: -45.7, eaves: [23.22, 37.85], eave: 18.7, peak: 22.1, windows: [[27.31, 33.01, 2, 7.6], [27.41, 33.01, 13.1, 17.95]] },
    bay: { x0: 1.97, x1: 16.6, z: -41.1, y0: 9.5, eaves: [1.05, 17.52], eave: 18.9, peak: 22.7, windows: [[6.59, 12.14, 13, 17.9], [13.75, 15.69, 15.1, 17.9], [2.94, 4.93, 15.1, 17.9]] },
    garage: { x0: 1.32, x1: 17.03, h: 7 }, single: { x0: -10.3, x1: -2.66, h: 7 },
    door: { x0: 19.99, x1: 24.08, h: 7.6 }, porch: { x: 19.18, z: -43.6, w: 2.4, h: 4.9, x0: 17.73, high: 12, low: 9.7 },
    // Garage side of the house and back of the single garage, from three photos (z0, z1, y0, y1)
    garageSideWindows: [[-12.7, -4.5, 3.55, 7], [-3.65, -1.8, 13.6, 17.6], [-13, -11.15, 13.6, 17.6], [-22.7, -17.75, 14.2, 17.6], [-37.8, -35.4, 16.8, 17.6]],
    backDoor: { x0: -11.1, x1: -8.5, h: 6.8, lamp: [-7.3, 6.9], camera: [-2.5, 7.7] },
    slab: [[-16, -12.4, -38, -9.6], [-12.5, -8.1, -14.6, -9.6]], // concrete beside the garage: x0, x1, z0, z1
    sideWindows: [[-18.9, -16.2, 7.8, 13.7], [-12.8, -10.7, 15.4, 17.4], [-26.4, -23.6, 16.6, 17.7], [-24.8, -23.4, 5, 7], [-5, -2, 14.9, 17.5], [-5, -2, 4.2, 7]], // z0, z1, y0, y1
    // Flower bed edge and plants, from one night photo; good to a few feet
    curb: [[21.3,-45.6],[19.0,-48.5],[18.2,-52],[19.9,-56.5],[21.4,-60.4],[24.1,-62.8],[28.3,-64.3],[33.0,-65.2],[37.9,-65.7],[44.6,-66.5]],
    bed: [[43.5,-60],[39.2,-52],[36.6,-45.1],[24.2,-45.1]],
    plants: [['tall',31.8,-49.4],['tall',25.9,-49.3],['pink',33.1,-53.4],['pink',31.5,-56.2],['pink',25.3,-54.5],['pink',34.7,-59.1],['low',38.1,-61.2],['low',34.4,-62.6],['low',28.5,-62.3],['low',37.3,-55.9],['low',27.5,-58.5]],
    // Driveway: only the part beside the garages and bed shows in photos; the rest is assumed
    drive: [[62,-69],[64,-83],[20,-87],[-14,-82],[-24,-68],[-24,-42],[-12.6,-37.9],[-1.1,-37.9],[-1.1,-39.6],[17.7,-39.6],[17.7,-45.9]],
    open: [[-52,-70],[-52,-100],[70,-100],[72,-60],[40,-45]] }, // kept free of drawn trees so the front can be seen
  // Where the level pad ends on the downhill side (photo)
  edge: [[57,-18],[57,9],[44,32],[13,86],[-13,108.5],[-46,109]],
};
