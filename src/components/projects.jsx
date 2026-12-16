import PropTypes from 'prop-types';
import SectionTable from './section-table';

function dateRange(entry) {
    if (entry.startDate && entry.endDate) return `${entry.startDate} – ${entry.endDate}`;
    return entry.startDate || entry.endDate;
}

function hasProjectDetails(entry) {
    return [entry.name, entry.role, entry.description, entry.url, entry.startDate, entry.endDate]
        .some(Boolean) || entry.technologies.some(Boolean);
}

function ProjectRow({ entry }) {
    const dates = dateRange(entry);
    const technologies = entry.technologies.filter(Boolean);

    return (
        <tr>
            {dates && <th className="date" scope="row">{dates}</th>}
            <td className="data" colSpan={dates ? undefined : 2}>
                {(entry.name || entry.role) && (
                    <span className="experience">{[entry.name, entry.role].filter(Boolean).join(' · ')}</span>
                )}
                {entry.description && <p>{entry.description}</p>}
                {entry.url && <div>{entry.url}</div>}
                {technologies.length > 0 && <div>{technologies.join(', ')}</div>}
            </td>
        </tr>
    );
}
ProjectRow.propTypes = { entry: PropTypes.object.isRequired };

export default function Projects({ entries }) {
    const visibleEntries = entries.filter(hasProjectDetails);

    return (
        <SectionTable title="Projects" emptyMessage="No projects added yet.">
            {visibleEntries.map((entry) => <ProjectRow key={entry.id} entry={entry} />)}
        </SectionTable>
    );
}
Projects.propTypes = { entries: PropTypes.arrayOf(PropTypes.object).isRequired };
