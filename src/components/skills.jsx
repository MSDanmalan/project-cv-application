import PropTypes from 'prop-types';
import SectionTable from './section-table';

function hasSkillDetails(entry) {
    return [entry.name, entry.category, entry.level].some(Boolean);
}

function SkillRow({ entry }) {
    const details = [entry.category, entry.level].filter(Boolean).join(' · ');

    return (
        <tr>
            <td className="data" colSpan={2}>
                {entry.name && <span className="experience">{entry.name}</span>}
                {details && <div>{details}</div>}
            </td>
        </tr>
    );
}
SkillRow.propTypes = { entry: PropTypes.object.isRequired };

export default function Skills({ entries }) {
    const visibleEntries = entries.filter(hasSkillDetails);

    return (
        <SectionTable title="Skills" emptyMessage="No skills added yet.">
            {visibleEntries.map((entry) => <SkillRow key={entry.id} entry={entry} />)}
        </SectionTable>
    );
}
Skills.propTypes = { entries: PropTypes.arrayOf(PropTypes.object).isRequired };
