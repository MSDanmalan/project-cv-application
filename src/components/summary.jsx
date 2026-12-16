import PropTypes from 'prop-types';
import SectionTable from './section-table';

export default function ProfessionalSummary({ summary }) {
    return (
        <SectionTable title="Professional Summary" emptyMessage="No professional summary added yet.">
            {summary.trim() ? (
                <tr>
                    <td className="data" colSpan={2}><p>{summary}</p></td>
                </tr>
            ) : null}
        </SectionTable>
    );
}

ProfessionalSummary.propTypes = { summary: PropTypes.string.isRequired };
