## My system: <StatLumina: Basketball League Stats>

**Developer:** <Rocelle Del Ocampo> (<BSIT-3A>)

### The problem in my own words
The Sta. Lumina inter-barangay basketball league currently records player statistics using paper box scores. Because of this, players and fans cannot easily see individual player performances, season averages, or league leaders. Choosing the season MVP is also difficult because the decision is based mostly on memory. StatLumina will solve this problem by organizing basketball statistics digitally and automatically calculating player averages and league leaders.

### Roles
| Role | What they can do |
| --- | --- |
| <League Admin> | Can manage teams, players, and game schedules. Can view standings and player statistics. |
| <Scorer> | Can enter, view, update, and delete box scores for games assigned to them. Can view standings and player statistics. |
| <Public/Viewer> | Can view team standings, player statistics, averages, and league leaders. |

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| <Teams> | id, team_name, barangay, coach |
| <Players> | id, team_id, player_name, jersey_number, position |
| <Box Scores> | id,  player_id, game_id, points, rebounds, assists |
| <Games> | id, home_team_id, away_team_id, game_date, assigned_scorer_id |

### Key feature
StatLumina automatically calculates each player's per-game averages for points, rebounds, and assists, and identifies the league leaders in each category. These calculations and access restrictions must also be checked in PHP to ensure that users cannot manipulate statistics or access unauthorized records by changing requests through the React frontend.

### Rules (who can do what)
- <Only the League Admin can create, update, and delete teams, players, and game schedules.>
- <Scorers can enter, view, update, and delete box scores only for games assigned to them.>
- <Users must log in with the correct account and role before accessing restricted features.>
- <Everyone can view team standings, player statistics, averages, and league leaders.>
- <All passwords must be securely hashed and never stored as plain text.>
- <All database operations must use prepared statements to protect against SQL injection.>
-<The system must support searching, filtering, and pagination when records exceed 20.>
```
## Activity 4
Added REST API endpoints, database schema, and Postman test screenshots.

