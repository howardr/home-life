// Every thing on the map has a permanent number, so "move 47 left" always means the same thing.
// Never reuse or renumber. Retired: 10 sign, 50 backyard tree, 80 sofa, 81 lounge chair, 82 rug, 84 twin beds, 85 corner cabinet, 90-93 neighbors' houses. `in`: 'roof' comes off with the roof, 'room'/'inside' only show with the roof off. `xmas`: hidden when Christmas is off. `at`: where the number sits,
// for things that are spread out.
export const ITEMS = {
  1: { name: 'Metal roof', at: [12, 8, 12.5], in: 'roof' }, 2: { name: 'Chimney' }, 3: { name: 'Arched window', in: 'roof' }, 4: { name: 'Front door' },
  5: { name: 'Porch roof', in: 'roof' }, 6: { name: 'Garage door' }, 7: { name: 'Windows', at: [19.7, -0.5, 7.5] }, 8: { name: 'Outside walls', at: [-0.5, 4, 4.4] },
  9: { name: 'Starlink dish', in: 'roof' }, 11: { name: 'Garage back door' }, 12: { name: 'Patio glass door' },

  20: { name: 'SUV' }, 21: { name: 'Recycling bin' }, 23: { name: 'Front fence', at: [32, -20.5, 3.5] }, 24: { name: 'Limestone wall', at: [50, -24.8, -1] }, 25: { name: 'Bunch grasses', at: [40.7, -22.3, 1] },
  26: { name: 'Front pecan' }, 27: { name: 'Crape myrtle' }, 28: { name: 'Front bed plants', at: [56.6, -1.6, 1.4] }, 29: { name: 'Street tree' },
  30: { name: 'Trash bin' }, 31: { name: 'Compost bin' }, 32: { name: 'Side gate' }, 33: { name: 'Christmas lights', at: [44.6, -9, 9], xmas: true }, 34: { name: 'Wreath', xmas: true }, 35: { name: 'Roof lights', at: [44, -2, 8.6], in: 'roof', xmas: true }, 36: { name: 'Wall lights', at: [40, -24.5, 0], xmas: true },

  40: { name: 'Patio wall', at: [-1, 44.8, 4] }, 41: { name: 'Patio steps' }, 42: { name: 'Smoker' }, 43: { name: 'Patio table' }, 44: { name: 'Stone urns', at: [4.6, 55.4, 5.5] },
  45: { name: 'Potted plants', at: [14.6, 47.4, 3.4] }, 46: { name: 'Fire pit' }, 47: { name: 'Loquat' }, 48: { name: 'Backyard pecan' }, 49: { name: 'Yellow-leaf shrubs', at: [18.6, 56.6, 5] },
  51: { name: 'Trampoline' }, 52: { name: 'Bamboo', at: [2, 85, 10] }, 53: { name: 'Fence-line shrubs', at: [33, 85.6, 6] }, 54: { name: 'Wood fence', at: [28, 88, 8.2] },
  55: { name: 'Wall behind the house', at: [24, 52, 3.9] }, 56: { name: 'Big oak behind the fence' }, 57: { name: 'Patio pecan' }, 59: { name: 'American flag', in: 'roof' }, 58: { name: 'Brick-edged bed', at: [8, 33.6, 0.4] },

  60: { name: 'Garage', at: [9, 12, 0], in: 'room' }, 62: { name: 'Small room by the garage', in: 'room' }, 63: { name: 'Back hall', at: [15.5, 25.5, 0], in: 'room' }, 64: { name: 'Kitchen', at: [22, 16, 0], in: 'room' },
  65: { name: 'Front room', at: [34.5, 17, 0], in: 'room' }, 66: { name: 'Living room', at: [27, 38.5, 0], in: 'room' }, 67: { name: 'Main bedroom', at: [43, 33, 0], in: 'room' }, 68: { name: 'Main bath', in: 'room' },
  69: { name: 'Main closet', in: 'room' }, 70: { name: 'Hall bath', in: 'room' }, 71: { name: 'Bedroom', at: [54, 22, 0], in: 'room' }, 72: { name: 'Hallway', in: 'room' },
  73: { name: 'Front bedroom', in: 'room' }, 74: { name: 'Entry closet', in: 'room' }, 75: { name: 'Front bedroom closet', in: 'room' }, 76: { name: 'Bedroom closet', in: 'room' }, 77: { name: 'Office', at: [20.2, 9.6, 0], in: 'room' },

  83: { name: 'Main bed', in: 'inside' }, 86: { name: 'Garage shelves', at: [1.4, 18, 3.2], in: 'inside' }, 87: { name: 'Fireplace', in: 'inside' },
  88: { name: 'Inside walls', at: [28.6, 14.5, 4.4], in: 'inside' },

  // Office furniture.
  120: { name: 'Desk', in: 'inside' }, 121: { name: 'Desk chair', in: 'inside' }, 122: { name: 'Bookcase', in: 'inside' }, 123: { name: 'Framed flag', in: 'inside' },
  124: { name: 'Book tower', in: 'inside' }, 125: { name: 'Armchairs', in: 'inside' }, 126: { name: 'Ottoman', in: 'inside' }, 127: { name: 'Office rug', in: 'inside' },
  128: { name: 'Frame TV', in: 'inside' }, 129: { name: 'Fireplace screen and tools', in: 'inside' }, 130: { name: 'Painted chest', in: 'inside' }, 131: { name: 'Mirror over the chest', in: 'inside' },
  // Sonos; `sonos` is the group (sonos.js).
  132: { name: 'Sonos Beam (soundbar)', in: 'inside', sonos: 'office' }, 133: { name: 'Sonos Era 100 (rear, by the tree)', in: 'inside', sonos: 'office' },
  134: { name: 'Sonos Era 100 (rear, on the book tower)', in: 'inside', sonos: 'office' }, 135: { name: 'Sonos Sub', in: 'inside', sonos: 'office' },
  136: { name: 'Sonos Five (Hallway, record player)', in: 'inside', sonos: 'hallway' },
  // Front room furniture.
  140: { name: 'Console table', in: 'inside' }, 141: { name: 'Mirror over the console', in: 'inside' }, 142: { name: 'South by San José posters', in: 'inside' },
  143: { name: 'Poster wall', at: [40, 21, 4.4], in: 'inside' }, 144: { name: 'Love seat', in: 'inside' }, 145: { name: 'Coffee table', in: 'inside' }, 146: { name: 'Leather chair', in: 'inside' },
  147: { name: 'Table and chairs', in: 'inside' }, 148: { name: 'Red rug', in: 'inside' }, 149: { name: 'Entry rug', in: 'inside' }, 150: { name: 'Side table by the window', in: 'inside' },
  151: { name: 'Painting by the front door', in: 'inside' }, 152: { name: 'Blue patterned chair', in: 'inside' }, 153: { name: 'Paper chain and poinsettias', in: 'inside', xmas: true }, 154: { name: 'Upholstered bench', in: 'inside' }, 155: { name: 'Christmas tree', in: 'inside', xmas: true }, 156: { name: 'Stockings', in: 'inside', xmas: true },

  // The front garden.
  160: { name: 'Stepping-stone path' }, 161: { name: 'Garden bed (mulch)', at: [26, -4, 0] }, 162: { name: 'Boxwood (west)' }, 163: { name: 'Yucca' },
  164: { name: 'Shrub (not sure what it is)' }, 165: { name: 'Boxwood (east)' }, 166: { name: 'Texas sage' }, 167: { name: 'Grass tufts', at: [26, -4.4, 0.6] },
  168: { name: 'Bougainvillea in a pot' }, 169: { name: 'Pot of white flowers' }, 170: { name: 'Garden gate' }, 171: { name: 'Front gate' }, 172: { name: 'Brick walk' },
  // The lawns: mowed, long, dry or dormant, each set on its own (lawn.js).
  173: { name: 'Backyard lawn', at: [35, 66, 3] }, 174: { name: 'Front lawn', at: [50, -12, 0] },

  // UT campus, the tile to the east.
  100: { name: 'UT Tower' }, 101: { name: 'Football stadium' }, 102: { name: 'Moody Center' }, 103: { name: 'Speedway', at: [171.7, 22, -4] }, 105: { name: 'Littlefield Fountain' },
  106: { name: 'Campus halls', at: [131.7, 78.5, 9] }, 107: { name: 'Campus trees', at: [133.7, 89, 4] },

  94: { name: 'Neighbor’s old oak' }, 95: { name: 'Neighborhood trees', at: [-28, -15, 8] },
};
