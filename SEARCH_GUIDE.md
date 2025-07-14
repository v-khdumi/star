# Search Functionality with Diacritics - User Guide

## Overview
The search functionality now supports Romanian diacritics seamlessly. Users can search with or without diacritics and get accurate results.

## How It Works

### Diacritics Normalization
The system automatically normalizes text to handle Romanian diacritics:
- ă → a
- â → a  
- î → i
- ș → s
- ț → t

### Search Examples

#### Person Search
| Search Query | Will Find |
|-------------|----------|
| `stefan` | Ștefan Bănulescu, Stefan Popescu, Ștefan Hrusca |
| `Ștefan` | Ștefan Bănulescu, Stefan Popescu, Ștefan Hrusca |
| `gheorghe` | Gheorghe Dinică, Gheorghe Popescu |
| `petrica` | Petrică Ionescu, Petrica Moldovan |

#### Institution Search
| Search Query | Will Find |
|-------------|----------|
| `teatrul` | Teatrul Național, Teatrul de Stat, Teatrul Municipal |
| `Teatrul` | Teatrul Național, Teatrul de Stat, Teatrul Municipal |
| `national` | Teatrul Național, Opera Națională |
| `bucuresti` | Teatrul Național din București, Opera Națională București |

#### Work Search
| Search Query | Will Find |
|-------------|----------|
| `padurea` | Pădurea Spânzuraților, Pădurea de fagi |
| `cantecul` | Cântecul lui Eminescu, Cântecul dorului |
| `intalnire` | Întâlnirea extraordinară, Întâlnirea de seară |

#### Production Search
| Search Query | Will Find |
|-------------|----------|
| `hamlet` | Hamlet, Hamlet 2023 |
| `othello` | Othello, Othello - versiune nouă |
| `macbeth` | Macbeth, MacBeth - adaptare modernă |

## Search Categories

### All Categories (default)
- Searches across all content types
- Prioritizes person names when query looks like a name
- Prioritizes institutions when query contains "teatrul", "opera", etc.

### Persons
- Searches first name, last name, and full name combinations
- Handles name order variations (first+last, last+first)
- Includes profession/qualification in results

### Institutions
- Searches institution names
- Includes location information
- Shows institution type

### Works
- Searches work titles in Romanian and original language
- Includes author information
- Shows publication details

### Productions
- Searches production titles
- Includes institution and venue information
- Shows premiere dates

## Advanced Search Features

### Smart Recognition
The system automatically detects:
- Person names (prioritizes person results)
- Institution names (prioritizes institution results)
- Known work titles
- Production titles

### Relevance Ranking
Results are ranked by:
1. Exact matches (highest priority)
2. Partial matches at word boundaries
3. Partial matches anywhere in text
4. Matches in related fields (author, institution, etc.)

### Deduplication
- Removes duplicate results
- Handles special cases (e.g., "Baltagul" shows only the correct work)

## Using the Search

### Basic Search
1. Enter your search term (with or without diacritics)
2. Select a category or use "All categories"
3. Click "Caută" (Search)

### Search Tips
- Use partial names: "stefan" finds all Ștefan/Stefan entries
- Institution searches: "teatrul" finds all theaters
- Work searches: "padurea" finds all works with "Pădurea"
- Don't worry about diacritics - the system handles them automatically

### Common Searches
- **Person names**: `stefan`, `gheorghe`, `maria`
- **Institutions**: `teatrul`, `opera`, `filarmonica`
- **Works**: `hamlet`, `othello`, `baltagul`
- **Productions**: `furtuna`, `visul`, `regele`

## Technical Implementation

### Client-Side
- Normalized search input
- Improved result ranking
- Real-time search suggestions

### Server-Side
- Database-level normalization
- Optimized queries for performance
- Comprehensive diacritics support

### Database
- Custom normalization function
- Indexed searches for performance
- Consistent text processing

## Benefits

1. **User-Friendly**: Works with or without diacritics
2. **Accurate**: Finds all relevant results
3. **Fast**: Optimized for performance
4. **Comprehensive**: Searches all content types
5. **Intelligent**: Prioritizes relevant results

## Troubleshooting

### No Results Found
- Try a shorter search term
- Check spelling
- Try searching in different categories
- Use partial words instead of full phrases

### Too Many Results
- Use more specific search terms
- Select a specific category
- Use exact phrases

### Wrong Results
- Use more specific search terms
- Check the selected category
- Try different keyword combinations